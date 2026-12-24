import { BotError, leaveChat } from "@/bot";
import { dbConnect } from "@/lib/db";
import { leaveAs } from "@/lib/telegram/bots";
import { TelegramGroup } from "@/lib/models/TelegramGroup";

export type DisconnectResult =
  | { ok: true; botLeft: boolean }
  | { ok: false; status: number; code: string; message: string };

/**
 * Disconnects one Telegram chat: the bot leaves it and it stops receiving broadcasts.
 * If Telegram can't be reached the chat stays connected, unless `force` is set; then it is
 * disconnected here anyway and the bot may still sit in the channel until removed by hand.
 */
export async function disconnectTelegramGroup(
  groupId: string,
  reason: "disconnected_by_partner" | "disconnected_by_admin",
  opts: { force?: boolean; partnerId?: unknown } = {}
): Promise<DisconnectResult> {
  await dbConnect();
  const group = await TelegramGroup.findOne({ _id: groupId, active: true, ...(opts.partnerId ? { partnerId: opts.partnerId } : {}) }).lean();
  if (!group) return { ok: false, status: 404, code: "not_found", message: "This channel is not connected (it may already be disconnected)." };

  // A channel connected through a sub-admin's own bot: that bot leaves, not the company bot.
  const leave = group.platformBot === false && group.managedBotId ? () => leaveAs(String(group.managedBotId), group.chatId) : () => leaveChat(group.chatId);
  let botLeft = true;
  try {
    await leave(); // already removed from the channel counts as done
  } catch (e) {
    botLeft = false;
    const notConfigured = e instanceof BotError && e.code === "bot_not_configured";
    if (!notConfigured && !opts.force) {
      return {
        ok: false,
        status: 502,
        code: "leave_failed",
        message: "Telegram did not confirm that the bot left the channel. You can try again, or disconnect anyway and remove the bot from the channel by hand.",
      };
    }
  }

  await TelegramGroup.updateOne({ _id: group._id }, { $set: { active: false, disconnectedAt: new Date(), disconnectReason: reason, joinsTrackedSince: null } });
  return { ok: true, botLeft };
}
