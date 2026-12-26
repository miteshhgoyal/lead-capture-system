/**
 * Telegram user sessions (MTProto). The Bot API has no post views and no channel statistics, so those come
 * from a normal Telegram account that is an admin of the channels. Sessions are stored encrypted.
 * Needs TELEGRAM_API_ID and TELEGRAM_API_HASH from https://my.telegram.org.
 */
import type { Types } from "mongoose";
import type { Api as ApiNs, TelegramClient as Client } from "teleproto";
import { dbConnect } from "@/lib/db";
import { TelegramSession } from "@/lib/models/ChannelStats";
import { ENCRYPTION_MISSING, encryptionReady, seal, unseal } from "@/lib/secret-box";

const apiId = () => Number(process.env.TELEGRAM_API_ID) || 0;
const apiHash = () => (process.env.TELEGRAM_API_HASH ?? "").trim();
export const mtprotoReady = (): boolean => apiId() > 0 && /^[a-f0-9]{32}$/i.test(apiHash());
export const MTPROTO_MISSING = "Channel statistics are not set up on the server yet (TELEGRAM_API_ID and TELEGRAM_API_HASH).";

// Loaded on demand: the library is only needed by the few requests that talk to Telegram this way.
const lib = () => import("teleproto");
export const telegramLib = lib;

async function connect(session: string): Promise<Client> {
  const { TelegramClient, sessions, Logger } = await lib();
  const client = new TelegramClient(new sessions.StringSession(session), apiId(), apiHash(), {
    connectionRetries: 2, requestRetries: 2, timeout: 10, autoReconnect: false, floodSleepThreshold: 15,
    langCode: "en", systemLangCode: "en", deviceModel: "Web dashboard", baseLogger: new Logger("none" as never),
  } as never);
  await client.connect();
  return client;
}
const sessionOf = (c: Client): string => c.session.save() as unknown as string;
const close = (c: Client | null) => c?.destroy().catch(() => undefined);
/** A client signed in with a stored (encrypted) session. The caller destroys it. */
export const connectStored = (sessionEnc: string): Promise<Client> => connect(unseal(sessionEnc));
export const codeOf = (e: unknown): string => String((e as { errorMessage?: string })?.errorMessage ?? (e instanceof Error ? e.message : ""));

const FRIENDLY: [RegExp, string][] = [
  [/PHONE_NUMBER_INVALID/, "Telegram does not know this phone number. Include the country code, like +91…"],
  [/PHONE_NUMBER_BANNED/, "Telegram has banned this phone number."],
  [/PHONE_CODE_(INVALID|EMPTY)/, "That code is wrong. Check the latest message from Telegram."],
  [/PHONE_CODE_EXPIRED/, "That code has expired. Start again to get a new one."],
  [/PASSWORD_HASH_INVALID/, "That password is wrong."],
  [/FLOOD/, "Telegram asks to wait before trying again. Please try later."],
  [/API_ID_INVALID/, "The server's Telegram API ID or hash is wrong. Ask the admin to check it."],
];
const explain = (e: unknown): string => FRIENDLY.find(([re]) => re.test(codeOf(e)))?.[1] ?? "Telegram did not answer as expected. Please try again.";

export type SignInResult = { ok: true; id: string; status: "code" | "password" | "active" } | { ok: false; status: number; error: string };
const SIGN_IN_MS = 10 * 60_000;

/** Step 1: Telegram sends a code to the account. */
export async function startSignIn(phoneIn: string, ownerAdminId: Types.ObjectId | null): Promise<SignInResult> {
  if (!encryptionReady()) return { ok: false, status: 503, error: ENCRYPTION_MISSING };
  if (!mtprotoReady()) return { ok: false, status: 503, error: MTPROTO_MISSING };
  const phone = phoneIn.replace(/[\s()-]/g, "");
  if (!/^\+\d{8,15}$/.test(phone)) return { ok: false, status: 400, error: "Enter the phone number with country code, like +91 98765 43210" };
  let client: Client | null = null;
  try {
    client = await connect("");
    const r = (await client.sendCode({ apiId: apiId(), apiHash: apiHash() }, phone)) as { phoneCodeHash?: string };
    if (!r.phoneCodeHash) return { ok: false, status: 502, error: "Telegram did not send a code. Please try again." };
    await dbConnect();
    const doc = await TelegramSession.create({
      ownerAdminId, phoneHint: phone.slice(-4), status: "code", expiresAt: new Date(Date.now() + SIGN_IN_MS),
      sessionEnc: seal(sessionOf(client)), pendingEnc: seal(JSON.stringify({ phone, hash: r.phoneCodeHash })),
    });
    return { ok: true, id: String(doc._id), status: "code" };
  } catch (e) {
    return { ok: false, status: 400, error: explain(e) };
  } finally {
    await close(client);
  }
}

/** Step 2: the code, and step 3 for accounts with two-step verification: the password. Neither is stored. */
export async function finishSignIn(id: string, ownerAdminId: Types.ObjectId | null, input: { code?: string; password?: string }): Promise<SignInResult> {
  await dbConnect();
  const s = await TelegramSession.findOneAndUpdate(
    { _id: id, ownerAdminId, status: { $in: ["code", "password"] }, expiresAt: { $gt: new Date() }, attempts: { $lt: 6 } },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" }
  ).select("+sessionEnc +pendingEnc").lean();
  if (!s?.pendingEnc) return { ok: false, status: 410, error: "This sign-in has expired. Start again." };
  const { phone, hash } = JSON.parse(unseal(s.pendingEnc)) as { phone: string; hash: string };

  let client: Client | null = null;
  try {
    const { Api, password } = await lib();
    client = await connect(unseal(s.sessionEnc));
    if (s.status === "code") {
      const code = (input.code ?? "").replace(/\D/g, "");
      if (!code) return { ok: false, status: 400, error: "Enter the code Telegram sent you" };
      try {
        await client.invoke(new Api.auth.SignIn({ phoneNumber: phone, phoneCodeHash: hash, phoneCode: code }));
      } catch (e) {
        if (!/SESSION_PASSWORD_NEEDED/.test(codeOf(e))) throw e;
        await TelegramSession.updateOne({ _id: s._id }, { $set: { status: "password", attempts: 0, sessionEnc: seal(sessionOf(client)) } });
        return { ok: true, id, status: "password" };
      }
    } else {
      if (!input.password) return { ok: false, status: 400, error: "Enter your two-step verification password" };
      const info = await client.invoke(new Api.account.GetPassword());
      await client.invoke(new Api.auth.CheckPassword({ password: await password.computeCheck(info, input.password) }));
    }
    const me = (await client.getMe()) as ApiNs.User;
    const telegramUserId = String(me.id);
    await TelegramSession.updateOne(
      { _id: s._id },
      {
        $set: {
          status: "active", sessionEnc: seal(sessionOf(client)), pendingEnc: null, expiresAt: null, attempts: 0, telegramUserId,
          username: me.username ?? null, name: [me.firstName, me.lastName].filter(Boolean).join(" ") || null, lastError: null,
        },
      }
    );
    // The same account signed in again replaces its older session here.
    await TelegramSession.deleteMany({ ownerAdminId, telegramUserId, _id: { $ne: s._id } });
    return { ok: true, id, status: "active" };
  } catch (e) {
    return { ok: false, status: 400, error: explain(e) };
  } finally {
    await close(client);
  }
}

/** Signs the session out at Telegram and forgets it. */
export async function removeSession(id: string): Promise<void> {
  await dbConnect();
  const s = await TelegramSession.findById(id).select("+sessionEnc status").lean();
  if (!s) return;
  if (s.status === "active" && mtprotoReady()) {
    let client: Client | null = null;
    try {
      const { Api } = await lib();
      client = await connect(unseal(s.sessionEnc));
      await client.invoke(new Api.auth.LogOut());
    } catch {
      /* already signed out */
    } finally {
      await close(client);
    }
  }
  await TelegramSession.deleteOne({ _id: id });
}

// ---------------------------------------------------------------- reading channels

export interface SourcePost {
  messageId: number;
  postedAt: Date;
  text: string;
  views: number | null;
  forwards: number | null;
  reactions: number | null;
  reactionList: { emoji: string; count: number }[];
}
export interface SourceChannel {
  followers: number | null;
  /** Joined / left per day from Telegram's own statistics; null when Telegram has none (small channels). */
  days: { day: string; joins: number; leaves: number }[] | null;
  posts: SourcePost[];
}
export interface ChannelSource {
  /** Chat ids (Bot API form, "-100…") where this account is an admin. */
  adminChannels(): Promise<Set<string>>;
  read(chatId: string): Promise<SourceChannel>;
  close(): Promise<void>;
}
export class SessionExpired extends Error {}

/** Joined / Left series of Telegram's followers graph. Unknown shapes give null, never a guess. */
export function parseFollowersGraph(data: string): SourceChannel["days"] {
  try {
    const g = JSON.parse(data) as { columns: [string, ...number[]][]; names: Record<string, string> };
    const series = (re: RegExp) => {
      const id = Object.keys(g.names).find((k) => re.test(g.names[k]));
      return id ? (g.columns.find((c) => c[0] === id)?.slice(1) as number[] | undefined) : undefined;
    };
    const x = g.columns.find((c) => c[0] === "x")?.slice(1) as number[] | undefined;
    const joined = series(/join/i);
    const left = series(/left/i);
    if (!x?.length || joined?.length !== x.length || left?.length !== x.length) return null;
    return x.map((t, i) => ({ day: new Date(t).toISOString().slice(0, 10), joins: Math.abs(joined[i]), leaves: Math.abs(left[i]) }));
  } catch {
    return null;
  }
}

const POSTS_PER_SYNC = 100;

async function openReal(session: string): Promise<ChannelSource> {
  const { Api } = await lib();
  const client = await connect(session);
  const entities = new Map<string, ApiNs.Channel>();
  const guard = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (e) {
      if (/AUTH_KEY_(UNREGISTERED|INVALID|DUPLICATED)|SESSION_(REVOKED|EXPIRED)|USER_DEACTIVATED/.test(codeOf(e))) throw new SessionExpired("signed out");
      throw e;
    }
  };
  return {
    adminChannels: () =>
      guard(async () => {
        for await (const d of client.iterDialogs({ limit: 1000 })) {
          const c = d.entity;
          if (c instanceof Api.Channel && c.broadcast && (c.creator || c.adminRights)) entities.set(`-100${String(c.id)}`, c);
        }
        return new Set(entities.keys());
      }),
    read: (chatId) =>
      guard(async () => {
        const channel = entities.get(chatId);
        if (!channel) throw new Error("not an admin of this channel");
        const full = (await client.invoke(new Api.channels.GetFullChannel({ channel }))).fullChat as ApiNs.ChannelFull;
        let days: SourceChannel["days"] = null;
        if (full.canViewStats) {
          try {
            const stats = await client.invoke(new Api.stats.GetBroadcastStats({ channel }), full.statsDc);
            let graph: ApiNs.TypeStatsGraph = (stats as ApiNs.stats.BroadcastStats).followersGraph;
            if (graph instanceof Api.StatsGraphAsync) graph = await client.invoke(new Api.stats.LoadAsyncGraph({ token: graph.token }), full.statsDc);
            if (graph instanceof Api.StatsGraph) days = parseFollowersGraph((graph.json as ApiNs.DataJSON).data);
          } catch (e) {
            if (/AUTH_KEY|SESSION_/.test(codeOf(e))) throw e;
            // Telegram has no statistics for this channel: joins and leaves stay unavailable from here.
          }
        }
        const posts: SourcePost[] = [];
        for (const m of await client.getMessages(channel, { limit: POSTS_PER_SYNC })) {
          if (!(m instanceof Api.Message)) continue; // "pinned a message" and the like
          const list = (m.reactions?.results ?? []).map((r) => ({ emoji: r.reaction instanceof Api.ReactionEmoji ? r.reaction.emoticon : r.reaction instanceof Api.ReactionPaid ? "⭐" : "custom", count: r.count }));
          posts.push({
            messageId: m.id,
            postedAt: new Date(m.date * 1000),
            text: (m.message || "(media)").slice(0, 300),
            views: m.views ?? null,
            forwards: m.forwards ?? null,
            // A post without a reactions block has none yet: Telegram leaves the block out.
            reactions: list.reduce((n, r) => n + r.count, 0),
            reactionList: list,
          });
        }
        return { followers: full.participantsCount ?? null, days, posts };
      }),
    close: async () => void (await close(client)),
  };
}

let opener: (session: string) => Promise<ChannelSource> = openReal;
/** Tests: read from a fake account (null = Telegram). */
export function setSourceOpener(f: typeof opener | null): void {
  opener = f ?? openReal;
}
export const openSource = (sessionEnc: string): Promise<ChannelSource> => opener(unseal(sessionEnc));
