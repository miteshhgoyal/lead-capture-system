/** The admin's connected Telegram account: picking it, and running one job on it at a time. */
import { TelegramSession } from "@/lib/models/ChannelStats";
import { openChannelGateway, TelegramError, type ChannelGateway } from "./channel-gateway";

const SESSION_LEASE_MS = 90_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** TELEGRAM_CHANNEL_ACCOUNT (its username) picks one when there are several. */
async function pickSession(preferred: string | null) {
  const account = (process.env.TELEGRAM_CHANNEL_ACCOUNT ?? "").trim().replace(/^@/, "");
  const filter = preferred
    ? { _id: preferred }
    : { ownerAdminId: null, ...(account ? { username: new RegExp(`^${account.replace(/\W/g, "")}$`, "i") } : {}) };
  const session = await TelegramSession.findOne({ ...filter, status: "active" as const }).sort({ createdAt: 1 }).select("+sessionEnc").lean();
  if (!session) {
    throw new TelegramError(
      preferred
        ? "The Telegram account that created this channel is no longer signed in. Sign it in again in FCL."
        : "No Telegram account is connected. In FCL open Admin > Messages > Connections and sign one in."
    );
  }
  return session;
}

/** One Telegram job per account at a time, across all server instances. */
export async function withTelegramAccount<T>(preferred: string | null, work: (tg: ChannelGateway, sessionId: string) => Promise<T>): Promise<T> {
  const session = await pickSession(preferred);
  const free = () => ({ _id: session._id, $or: [{ onboardingLockUntil: null }, { onboardingLockUntil: { $lt: new Date() } }] });
  let locked = false;
  for (let i = 0; i < 40 && !locked; i++) {
    locked = Boolean((await TelegramSession.updateOne(free(), { $set: { onboardingLockUntil: new Date(Date.now() + SESSION_LEASE_MS) } })).modifiedCount);
    if (!locked) await sleep(500);
  }
  if (!locked) throw new TelegramError("The Telegram account is busy with another request. Retry in a moment.");
  let tg: ChannelGateway | null = null;
  try {
    tg = await openChannelGateway(session.sessionEnc);
    return await work(tg, String(session._id));
  } finally {
    await tg?.close();
    await TelegramSession.updateOne({ _id: session._id }, { $set: { onboardingLockUntil: null } });
  }
}
