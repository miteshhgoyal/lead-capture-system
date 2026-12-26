/**
 * Delivery state machine for Telegram broadcasts. Every transition is a conditional
 * findOneAndUpdate on the current status, so two requests (double click, two tabs, the
 * after() worker and the cron job) can never both act on the same delivery.
 */
import type { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { BotError, rewrite, sendToChat } from "@/bot";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery, type IDelivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import type { BroadcastScope } from "@/lib/models/Broadcast";
import { getSettings } from "@/lib/settings";
import type { IMediaFile } from "@/lib/models/MediaFile";
import { PLATFORM } from "./bots";
import { loadMedia } from "./broadcast-media";
import { notePost } from "./events";
import { keepFiles, mediaSender } from "./media";
import { MAX_CAPTION } from "./media-rules";
import { DEFAULT_STYLE } from "./styles";
import { personalize, replaceSenderNames } from "./personalize";
import { brokerLinkFor, loadBrokerTeam } from "./broker-link";
import { hasBrokerPlaceholder, insertLink, maskLink, restoreLink, variationNote } from "./promo";

export const APPROVAL_WINDOW_MS = 24 * 3600 * 1000;
/** A `generating` delivery untouched for this long was left behind by a process that died. */
const STUCK_GENERATING_MS = 10 * 60 * 1000;
/** A `sending` delivery can be retried once its last attempt is this old (the bot dedupes on request_id anyway). */
const SEND_LOCK_MS = 60 * 1000;

/** Attached files stay this long, for approvals, retries and the history. */
const KEEP_MEDIA_MS = 60 * 24 * 3600 * 1000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Pause between rewrite calls, for the Gemini free-tier per-minute limit. */
const REWRITE_DELAY_MS = 4500;
export function rewriteDelayMs(): number {
  return REWRITE_DELAY_MS;
}

const approvalCutoff = () => new Date(Date.now() - APPROVAL_WINDOW_MS);
const errCode = (e: unknown) => (e instanceof BotError ? e.code : e instanceof Error ? e.message : "unknown_error").slice(0, 200);

async function rewriteWithRetry(text: string, style: string, note?: string): Promise<{ text: string; unchanged: boolean }> {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await rewrite(text, style, note);
      if (typeof r.text !== "string" || !r.text.trim()) throw new BotError(502, "empty_rewrite");
      return { text: r.text, unchanged: r.unchanged === true };
    } catch (e) {
      if (attempt >= 3 || !(e instanceof BotError) || !e.transient || e.code === "bot_not_configured") throw e;
      await sleep(e.status === 429 ? 20_000 * attempt : 3000 * attempt);
    }
  }
}

/** Telegram's text limit is much lower next to a photo or video: ask for a shorter version, else use the original. */
async function rewriteCaption(text: string, style: string, note?: string): Promise<{ text: string; unchanged: boolean }> {
  const r = await rewriteWithRetry(text, style, note);
  if (r.text.length <= MAX_CAPTION) return r;
  const short = await rewriteWithRetry(text, `Keep it under 800 characters. ${style}`, note);
  return short.text.length <= MAX_CAPTION ? short : { text, unchanged: true };
}

type Claimed = Pick<IDelivery, "_id" | "broadcastId" | "partnerId" | "style" | "preview" | "pendingSince"> &
  Partial<Pick<IDelivery, "sourceText" | "promoLink" | "variant" | "regenerations">>;

/** Names the admin uses in broadcasts: Settings list + the default mentor name. */
export async function adminSenderNames(): Promise<string[]> {
  const s = await getSettings();
  return [...(s.telegramSenderNames ?? []), s.defaultMentorName].filter((n): n is string => !!n && n.trim().length >= 2);
}

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();

/** Rewrites a delivery that this caller has already moved to `generating`. */
async function runRewrite(d: Claimed): Promise<{ ok: true; preview: string } | { ok: false; error: string }> {
  let preview: string;
  let version: number;
  let autoSend = false;
  const partner = await Partner.findById(d.partnerId).select("name telegramAutoApprove").lean();
  try {
    const b = await Broadcast.findById(d.broadcastId).select("text autoSend media").lean();
    if (!b) throw new Error("broadcast_missing");
    autoSend = b.autoSend === true;
    const source = d.sourceText || b.text;
    const files = b.media?.length ?? 0;
    const link = d.promoLink || null;
    const input = link ? maskLink(source, link) : source;
    const hint = (d.variant ?? 0) + (d.regenerations ?? 0);
    const run = (note?: string) => (files ? rewriteCaption : rewriteWithRetry)(input, d.style, note);
    // Only photos or videos: there is nothing to rewrite.
    let r = !source.trim() && files ? { text: "", unchanged: true } : await run(link ? variationNote(hint) : undefined);
    // A promo must not read the same in two channels: try another angle, and hold it back if that fails too.
    if (link && r.unchanged) r = await run(variationNote(hint + 1));
    if (link && r.unchanged) throw new Error("rewrite_unchanged");
    // The model may put an admin name back: the partner's channel always speaks as the partner.
    if (partner?.name) r.text = replaceSenderNames(r.text, partner.name, await adminSenderNames());
    if (link) {
      r.text = restoreLink(r.text, link, input);
      if (files && r.text.length > MAX_CAPTION) throw new Error("caption_too_long");
    }
    const done = await Delivery.findOneAndUpdate(
      { _id: d._id, status: "generating" },
      {
        $set: {
          status: "pending_approval",
          preview: r.text,
          unchanged: r.unchanged,
          pendingSince: d.pendingSince ?? new Date(),
          generatingSince: null,
          error: null,
          failedStage: null,
        },
        $inc: { version: 1 },
      },
      { returnDocument: "after" }
    ).lean();
    if (!done) return { ok: false, error: "state_changed" };
    preview = r.text;
    version = done.version;
  } catch (e) {
    const error = errCode(e);
    // A regenerate that failed keeps the previous preview so the partner can still approve or reject it.
    const update = d.preview
      ? { $set: { status: "pending_approval", generatingSince: null, error } }
      : { $set: { status: "failed", failedStage: "generate", generatingSince: null, error } };
    await Delivery.updateOne({ _id: d._id, status: "generating" }, update);
    return { ok: false, error };
  }

  // Admin chose "send automatically" for this broadcast, or the partner opted into auto-approval.
  if (autoSend || partner?.telegramAutoApprove) {
    const result = await approveDelivery(String(d._id), d.partnerId, version, { autoApproved: true });
    if (!result.ok) console.error(`[telegram] auto-send failed for delivery ${d._id}: ${result.error}`);
  }
  return { ok: true, preview };
}

/** Generates the previews of one broadcast, one rewrite at a time with a pause in between. */
export async function generateBroadcast(broadcastId: Types.ObjectId | string): Promise<void> {
  await dbConnect();
  const ids = await Delivery.find({ broadcastId, status: "generating" }).select("_id").sort({ _id: 1 }).lean();
  const delay = rewriteDelayMs();
  for (let i = 0; i < ids.length; i++) {
    if (i > 0) await sleep(delay);
    // Re-claim: touching generatingSince keeps the cron job from picking this one up at the same time.
    const d = await Delivery.findOneAndUpdate(
      { _id: ids[i]._id, status: "generating" },
      { $set: { generatingSince: new Date() } },
      { returnDocument: "after" }
    ).lean();
    if (d) await runRewrite(d);
  }
}

export interface BroadcastOptions {
  /** Post right after the rewrite, without partner approval. */
  autoSend?: boolean;
  scope?: BroadcastScope;
  /** Photos and videos to send with it, already checked (see checkMedia). */
  media?: IMediaFile[];
  /** Broker promo: give every channel its own Bynix link. Implied by {broker_link} in the text. */
  promo?: boolean;
}

/** Channels a new broadcast would reach (active chats of active partners). */
export async function broadcastTargets(scope: BroadcastScope = "all") {
  await dbConnect();
  const groups = await TelegramGroup.find({ active: true, partnerId: { $ne: null }, platformBot: { $ne: false }, ...(scope === "primary" ? { isPrimary: true } : {}) })
    .select("_id partnerId")
    .lean();
  const partners = await Partner.find({ _id: { $in: groups.map((g) => g.partnerId ?? null) }, isActive: true })
    .select("_id name slug telegramLink style bynixReferralLink createdByAdminId")
    .lean();
  const byId = new Map(partners.map((p) => [String(p._id), p]));
  const targets = groups.filter((g) => byId.has(String(g.partnerId)));
  return { targets, partners: byId };
}

/** For the compose screen: which link the channels would get in a broker promo. */
export async function brokerReach(scope: BroadcastScope = "all") {
  const [{ targets, partners }, team] = await Promise.all([broadcastTargets(scope), loadBrokerTeam()]);
  let own = 0;
  let ours = 0;
  let none = 0;
  let sample: { partner: string; link: string } | null = null;
  for (const g of targets) {
    const p = partners.get(String(g.partnerId))!;
    const link = brokerLinkFor(p, team);
    if (!link) none++;
    else {
      if (link.source === "partner") own++;
      else ours++;
      sample ??= { partner: p.name, link: link.block };
    }
  }
  return { channels: targets.length, own, ours, none, sample };
}

/**
 * Fan-out: one Delivery per target channel, with the text personalised for that partner
 * (their name instead of the admin's). Previews are generated separately.
 */
export async function createBroadcast(
  text: string,
  createdBy: string,
  opts: BroadcastOptions = {}
): Promise<{ id: string; deliveries: number; skipped: number }> {
  const scope = opts.scope ?? "all";
  const reached = await broadcastTargets(scope);
  const { partners } = reached;
  const promo = opts.promo === true || hasBrokerPlaceholder(text);
  const links = new Map<string, string>();
  if (promo && reached.targets.length) {
    const team = await loadBrokerTeam();
    for (const [pid, p] of partners) {
      const link = brokerLinkFor(p, team);
      if (link) links.set(pid, link.block);
    }
  }
  // A promo without a link is pointless: those channels are left out.
  const targets = promo ? reached.targets.filter((g) => links.has(String(g.partnerId))) : reached.targets;
  const senderNames = targets.length ? await adminSenderNames() : [];

  const media = (opts.media ?? []).map((m) => ({ fileId: String(m._id), kind: m.kind }));
  if (media.length) await keepFiles(media.map((m) => m.fileId), new Date(Date.now() + KEEP_MEDIA_MS));
  const b = await Broadcast.create({ text, media, createdBy, deliveryCount: targets.length, autoSend: opts.autoSend === true, scope, promo });
  if (targets.length) {
    const now = new Date();
    await Delivery.insertMany(
      targets.map((g, i) => {
        const p = partners.get(String(g.partnerId))!;
        const own = personalize(text, { name: p.name, slug: p.slug, telegramLink: p.telegramLink }, { senderNames, siteUrl: siteUrl() });
        const link = links.get(String(g.partnerId));
        return {
          broadcastId: b._id,
          groupId: g._id,
          partnerId: g.partnerId,
          sourceText: link ? insertLink(own, link) : own,
          ...(link ? { promoLink: link, variant: i } : {}),
          style: p.style?.trim() || DEFAULT_STYLE,
          status: "generating",
          generatingSince: now,
        };
      })
    );
  }
  return { id: String(b._id), deliveries: targets.length, skipped: reached.targets.length - targets.length };
}

/** Puts a broadcast's failed rewrites back in the queue (send failures are left alone). */
export async function requeueFailedRewrites(broadcastId: string): Promise<number> {
  await dbConnect();
  const r = await Delivery.updateMany(
    { broadcastId, status: "failed", failedStage: "generate" },
    { $set: { status: "generating", generatingSince: new Date(), error: null, failedStage: null } }
  );
  return r.modifiedCount;
}

export type ActionResult = { ok: true; [k: string]: unknown } | { ok: false; status: number; error: string; retryable?: boolean };

export async function regenerateDelivery(id: string, partnerId: Types.ObjectId): Promise<ActionResult> {
  await dbConnect();
  const partner = await Partner.findById(partnerId).select("style").lean();
  const style = partner?.style?.trim() || DEFAULT_STYLE;
  const d = await Delivery.findOneAndUpdate(
    { _id: id, partnerId, status: "pending_approval", pendingSince: { $gte: approvalCutoff() } },
    { $set: { status: "generating", generatingSince: new Date(), style }, $inc: { regenerations: 1 } },
    { returnDocument: "after" }
  ).lean();
  if (!d) return notActionable(id, partnerId);
  const r = await runRewrite(d);
  return r.ok ? { ok: true, preview: r.preview } : { ok: false, status: 502, error: r.error };
}

export async function rejectDelivery(id: string, partnerId: Types.ObjectId): Promise<ActionResult> {
  await dbConnect();
  const d = await Delivery.findOneAndUpdate({ _id: id, partnerId, status: "pending_approval" }, { $set: { status: "rejected" } });
  return d ? { ok: true } : notActionable(id, partnerId);
}

/**
 * Posts the stored preview. `version` must match the preview the partner was shown, so a
 * regenerate in another tab can never cause a text they did not see to be sent.
 * A delivery left in `sending` (timeout, rate limit) can be approved again: the same
 * request_id (the delivery id) makes the bot post it at most once.
 */
export async function approveDelivery(
  id: string,
  partnerId: Types.ObjectId,
  version: number,
  opts: { autoApproved?: boolean; enableAutoApprove?: boolean } = {}
): Promise<ActionResult> {
  await dbConnect();
  const current = await Delivery.findOne({ _id: id, partnerId }).select("status version groupId pendingSince").lean();
  if (!current) return { ok: false, status: 404, error: "not_found" };
  if (current.status === "sent") return { ok: true, alreadySent: true };

  const group = await TelegramGroup.findById(current.groupId).select("chatId active partnerId").lean();
  if (!group || !group.active || String(group.partnerId) !== String(partnerId)) {
    return { ok: false, status: 409, error: "group_disconnected" };
  }

  const now = new Date();
  let claimed: IDelivery | null = null;
  if (current.status === "pending_approval") {
    if (current.version !== version) return { ok: false, status: 409, error: "preview_changed" };
    claimed = await Delivery.findOneAndUpdate(
      { _id: id, partnerId, status: "pending_approval", version, pendingSince: { $gte: approvalCutoff() } },
      {
        $set: {
          status: "sending",
          approvedAt: now,
          sendAttemptAt: now,
          error: null,
          ...(opts.autoApproved ? { autoApproved: true } : {}),
        },
      },
      { returnDocument: "after" }
    ).lean();
  } else if (current.status === "sending") {
    claimed = await Delivery.findOneAndUpdate(
      { _id: id, partnerId, status: "sending", $or: [{ sendAttemptAt: null }, { sendAttemptAt: { $lt: new Date(now.getTime() - SEND_LOCK_MS) } }] },
      { $set: { sendAttemptAt: now } },
      { returnDocument: "after" }
    ).lean();
    if (!claimed) return { ok: false, status: 409, error: "in_progress", retryable: true };
  }
  if (!claimed) return notActionable(id, partnerId);
  if (opts.enableAutoApprove) {
    try {
      const saved = await Partner.updateOne({ _id: partnerId }, { $set: { telegramAutoApprove: true } });
      if (!saved.matchedCount) throw new Error("partner_not_found");
    } catch (e) {
      await Delivery.updateOne(
        { _id: id, partnerId, status: "sending", version },
        { $set: { status: "pending_approval", approvedAt: null, sendAttemptAt: null } }
      );
      throw e;
    }
  }
  const media = (await Broadcast.findById(claimed.broadcastId).select("media").lean())?.media ?? [];
  if (!claimed.preview && !(media.length && claimed.preview === "")) {
    await Delivery.updateOne({ _id: id, status: "sending" }, { $set: { status: "failed", failedStage: "send", error: "no_preview" } });
    return { ok: false, status: 409, error: "no_preview" };
  }

  const files = media.length ? await loadMedia(media.map((m) => m.fileId)) : [];
  if (!files) {
    await Delivery.updateOne({ _id: id, status: "sending" }, { $set: { status: "failed", failedStage: "send", error: "media_expired" } });
    return { ok: false, status: 410, error: "media_expired" };
  }

  try {
    const post = files.length ? mediaSender(files) : null;
    let album: number[] = [];
    const sent = await sendToChat(group.chatId, claimed.preview, String(claimed._id), post ? async (chat, text) => ({ message_id: (album = await post(PLATFORM, chat, text))[0] }) : undefined);
    const shown = claimed.preview || "(photo or video)";
    const sentAt = new Date();
    const marked = await Delivery.updateOne(
      { _id: id, status: "sending" },
      { $set: { status: "sent", sentAt, telegramMessageId: sent.message_id, ...(album.length > 1 ? { telegramMessageIds: album } : {}), error: null } }
    );
    if (marked.modifiedCount) {
      await TelegramGroup.updateOne(
        { _id: group._id },
        { $set: { lastSentAt: sentAt, lastSentText: shown.slice(0, 500), lastDeliveryId: claimed._id }, $inc: { sentCount: 1 } }
      );
      await notePost(group._id, sent.message_id, shown, sentAt).catch(() => undefined);
    }
    return { ok: true, messageId: sent.message_id };
  } catch (e) {
    const error = errCode(e);
    if (e instanceof BotError && e.transient) {
      // Outcome unknown or deferred: stay in `sending` so the partner can retry with the same request_id.
      await Delivery.updateOne({ _id: id, status: "sending" }, { $set: { error } });
      return { ok: false, status: 502, error, retryable: true };
    }
    await Delivery.updateOne({ _id: id, status: "sending" }, { $set: { status: "failed", failedStage: "send", error } });
    if (e instanceof BotError && (e.status === 403 || e.status === 404)) {
      await TelegramGroup.updateOne({ _id: group._id }, { $set: { active: false, disconnectedAt: new Date(), disconnectReason: error } });
    }
    return { ok: false, status: 502, error };
  }
}

/** Explains why a conditional update matched nothing, expiring the delivery on the way if it is too old. */
async function notActionable(id: string, partnerId: Types.ObjectId): Promise<ActionResult> {
  const d = await Delivery.findOne({ _id: id, partnerId }).select("status pendingSince").lean();
  if (!d) return { ok: false, status: 404, error: "not_found" };
  if (d.status === "pending_approval" && d.pendingSince && d.pendingSince < approvalCutoff()) {
    await Delivery.updateOne({ _id: id, status: "pending_approval" }, { $set: { status: "expired" } });
    return { ok: false, status: 410, error: "expired" };
  }
  return { ok: false, status: 409, error: d.status === "expired" ? "expired" : "not_pending" };
}

/** Marks pending previews older than the approval window as expired. Cheap: safe to call on page load. */
export async function expireStale(): Promise<number> {
  await dbConnect();
  const r = await Delivery.updateMany({ status: "pending_approval", pendingSince: { $lt: approvalCutoff() } }, { $set: { status: "expired" } });
  return r.modifiedCount;
}

/** Previews the partner can still approve (inside the 24h window). */
export async function countPendingApprovals(partnerId: Types.ObjectId): Promise<number> {
  await dbConnect();
  return Delivery.countDocuments({ partnerId, status: "pending_approval", pendingSince: { $gte: approvalCutoff() } });
}

/** Picks up `generating` work a dead process left behind (the after() worker can be killed). */
export async function resumeStuckGeneration(opts: { max: number; budgetMs: number }): Promise<number> {
  await dbConnect();
  const started = Date.now();
  const stuckBefore = () => new Date(Date.now() - STUCK_GENERATING_MS);
  const delay = rewriteDelayMs();
  let done = 0;
  while (done < opts.max && Date.now() - started < opts.budgetMs) {
    if (done > 0) await sleep(delay);
    const d = await Delivery.findOneAndUpdate(
      { status: "generating", generatingSince: { $lt: stuckBefore() } },
      { $set: { generatingSince: new Date() } },
      { sort: { generatingSince: 1 }, returnDocument: "after" }
    ).lean();
    if (!d) break;
    await runRewrite(d);
    done++;
  }
  return done;
}
