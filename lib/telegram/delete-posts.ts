/** Takes AI broadcast messages back out of the partners' channels. */
import { BadRequest, Forbidden, RetryAfter } from "@/bot/telegram";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery, type IDelivery } from "@/lib/models/Delivery";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { callBot, PLATFORM } from "./bots";

export const DELETE_MAX = 500;
const WORKERS = 5;
/** Telegram allows about 30 calls a second per bot; five workers with this pause stay below it. */
const PAUSE_MS = 250;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface DeleteResult {
  /** Removed from the channel. */
  deleted: number;
  /** Stopped before they were posted. */
  stopped: number;
  /** Nothing to delete: failed, rejected, expired or already deleted. */
  skipped: number;
  failed: { id: string; error: string }[];
}

async function deleteOne(chatId: string, messageId: number): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await callBot(PLATFORM, "deleteMessage", { chat_id: chatId, message_id: messageId }, 15_000);
      return;
    } catch (e) {
      // Someone removed it by hand already: that is what was asked for.
      if (e instanceof BadRequest && /message to delete not found/i.test(e.message)) return;
      if (!(e instanceof RetryAfter) || e.retryAfter > 30 || attempt >= 3) throw e;
      await sleep((e.retryAfter + 1) * 1000);
    }
  }
}

function reason(e: unknown): string {
  if (e instanceof Forbidden || (e instanceof BadRequest && /chat not found/i.test(e.message))) return "The bot is no longer in this channel. Delete it there by hand.";
  if (e instanceof BadRequest) return "Telegram did not allow it. The message may be older than 48 hours. Delete it there by hand.";
  if (e instanceof RetryAfter) return "Telegram's limit was reached. Try again in a minute.";
  return "Telegram did not answer. Try again.";
}

/**
 * `onlyBy`: only broadcasts created by this account (traders). Messages still being written or waiting for
 * approval are stopped, so a wrong message does not reach the remaining channels.
 */
export async function deletePosts(filter: { ids: string[] } | { broadcastId: string }, by: string, onlyBy: string | null): Promise<DeleteResult> {
  const found = await Delivery.find("ids" in filter ? { _id: { $in: filter.ids } } : { broadcastId: filter.broadcastId }).limit(DELETE_MAX).lean();
  const broadcasts = await Broadcast.find({ _id: { $in: found.map((d) => d.broadcastId) } }).select("createdBy media").lean();
  const bById = new Map(broadcasts.map((b) => [String(b._id), b]));
  const out: DeleteResult = { deleted: 0, stopped: 0, skipped: 0, failed: [] };
  const mark = { status: "deleted" as const, deletedAt: new Date(), deletedBy: by, error: null };

  const handle = async (d: IDelivery): Promise<void> => {
    const id = String(d._id);
    const b = bById.get(String(d.broadcastId));
    if (onlyBy && b?.createdBy !== onlyBy) return void out.failed.push({ id, error: "You can only delete your own broadcasts." });
    let sent: IDelivery | null = d;
    if (d.status === "generating" || d.status === "pending_approval") {
      const r = await Delivery.updateOne({ _id: d._id, status: { $in: ["generating", "pending_approval"] } }, { $set: { ...mark, generatingSince: null } });
      if (r.modifiedCount) return void out.stopped++;
      // It moved on in the meantime.
      sent = await Delivery.findById(d._id).lean();
    }
    if (sent?.status === "sending") return void out.failed.push({ id, error: "It is being sent right now. Try again in a minute." });
    if (sent?.status !== "sent" || !sent.telegramMessageId) return void out.skipped++;

    const ids = sent.telegramMessageIds?.length ? sent.telegramMessageIds : [sent.telegramMessageId];
    const group = await TelegramGroup.findById(d.groupId).select("chatId").lean();
    let error = "";
    if (!group) error = "This channel is no longer known. Delete it there by hand.";
    // Albums sent before every id was stored: never guess which posts belong to it.
    else if (ids.length < (b?.media?.length ?? 0)) error = "This album was sent before albums could be deleted here. Delete it there by hand.";
    else {
      try {
        for (const m of ids) await deleteOne(group.chatId, m);
      } catch (e) {
        error = reason(e);
      }
    }
    if (error) {
      out.failed.push({ id, error });
      await Delivery.updateOne({ _id: d._id, status: "sent" }, { $set: { error: `Not deleted: ${error}` } });
      return;
    }
    await Delivery.updateOne({ _id: d._id, status: "sent" }, { $set: mark });
    out.deleted++;
  };

  // What has not been posted yet is stopped first.
  const queue = [...found.filter((d) => d.status !== "sent"), ...found.filter((d) => d.status === "sent")];
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      for (let d = queue.shift(); d; d = queue.shift()) {
        await handle(d as IDelivery);
        if (d.status === "sent") await sleep(PAUSE_MS);
      }
    })
  );
  return out;
}
