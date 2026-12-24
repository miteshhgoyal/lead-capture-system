import { Types } from "mongoose";
import { z } from "zod";
import { isId, scoped } from "@/lib/admin-route";
import { ownerFilter } from "@/lib/admin-scope";
import { parseRange } from "@/lib/app-time";
import { fail, json, readJson } from "@/lib/http";
import { readFilters, selectScope } from "@/lib/insights";
import { ChannelMember } from "@/lib/models/ChannelStats";
import { Lead } from "@/lib/models/Lead";
import { ManagedBot } from "@/lib/models/Messaging";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { LinkClick, TrackingLink } from "@/lib/models/Tracking";
import { hit } from "@/lib/rate-limit";
import { tableResponse } from "@/lib/tables";
import { botKeyOf, callBot, PLATFORM } from "@/lib/telegram/bots";
import { botToken } from "@/bot/config";
import { ensureLink, goUrl } from "@/lib/tracking";

const KIND = { page: "Landing page", bynix: "Bynix", invite: "Channel invite", bot: "Bot start" } as const;

/** Tracking links of the partners in scope, with what each one brought. */
export const GET = scoped(async ({ sp, scope }) => {
  const { range } = parseRange(sp);
  const sel = await selectScope(scope, readFilters(sp));
  const partners = new Map(sel.partners.map((p) => [String(p._id), p.name]));
  const channels = new Map(sel.channels.map((c) => [String(c._id), c.title || c.chatId]));
  const links = await TrackingLink.find({ $or: [{ partnerId: { $in: sel.partners.map((p) => p._id) } }, { partnerId: null, channelId: { $in: sel.channels.map((c) => c._id) } }] }).lean();
  const shown = links.filter((l) => !sp.get("channel") || channels.has(String(l.channelId)));
  const ids = shown.map((l) => l._id);
  const at = { $gte: range.start, $lt: range.end };
  const [clicks, joins, leads] = await Promise.all([
    LinkClick.aggregate<{ _id: unknown; n: number; u: number }>([{ $match: { linkId: { $in: ids }, at } }, { $group: { _id: { l: "$linkId", v: "$visitor" }, n: { $sum: 1 } } }, { $group: { _id: "$_id.l", n: { $sum: "$n" }, u: { $sum: 1 } } }]),
    ChannelMember.aggregate<{ _id: unknown; n: number }>([{ $match: { linkId: { $in: ids }, joinedAt: at } }, { $group: { _id: "$linkId", n: { $sum: 1 } } }]),
    Lead.aggregate<{ _id: unknown; n: number }>([{ $match: { trackingLinkId: { $in: ids }, createdAt: at } }, { $group: { _id: "$trackingLinkId", n: { $sum: 1 } } }]),
  ]);
  const m = <T extends { _id: unknown }>(r: T[]) => new Map(r.map((x) => [String(x._id), x]));
  const [c, j, l] = [m(clicks), m(joins), m(leads)];
  const rows = shown.map((x) => {
    const id = String(x._id);
    return {
      id, url: goUrl(x.code), kind: KIND[x.kind], partner: partners.get(String(x.partnerId)) ?? "", channel: channels.get(String(x.channelId)) ?? "", active: x.active,
      clicks: c.get(id)?.n ?? 0, uniqueClicks: c.get(id)?.u ?? 0, joins: x.kind === "invite" ? (j.get(id)?.n ?? 0) : null, signups: x.kind === "page" ? (l.get(id)?.n ?? 0) : null,
    };
  });
  return tableResponse(rows, sp, {
    search: (r) => [r.partner, r.channel, r.kind, r.url],
    defaultSort: "clicks",
    sort: { partner: (r) => r.partner, kind: (r) => r.kind, clicks: (r) => r.clicks, joins: (r) => r.joins, signups: (r) => r.signups },
    csv: { name: `tracking_links_${range.from}_${range.to}`, columns: [["Partner", (r) => r.partner], ["Channel", (r) => r.channel], ["Kind", (r) => r.kind], ["Link", (r) => r.url], ["Clicks", (r) => r.clicks], ["Unique clicks", (r) => r.uniqueClicks], ["Joins", (r) => r.joins], ["Registrations", (r) => r.signups]] },
  });
});

const Body = z.object({ partnerId: z.string() });

/** Makes every missing link of one partner: page and Bynix (overall and per channel), channel invites, bot start. */
export const POST = scoped(async ({ req, admin, scope }) => {
  const body = Body.safeParse(await readJson(req));
  if (!body.success || !isId(body.data.partnerId)) return fail(400, "Choose a partner");
  if (!(await hit(`links_${admin.id}`, 60, 3600)).ok) return fail(429, "Too many requests. Try again later.");
  const sel = await selectScope(scope, { subadmin: "", source: "", channel: "", partner: body.data.partnerId });
  const partner = sel.partners[0];
  if (!partner) return fail(404, "Partner not found");
  const base = { partnerId: partner._id as Types.ObjectId, createdBy: admin.email };
  for (const channelId of [null, ...sel.channels.map((c) => c._id)]) for (const kind of ["page", "bynix"] as const) await ensureLink({ ...base, kind, channelId });

  const bots = await ManagedBot.find({ ...ownerFilter(scope), active: true }).select("_id").lean();
  for (const botKey of [...(botToken() ? [PLATFORM] : []), ...bots.map((b) => String(b._id))]) await ensureLink({ ...base, kind: "bot", botKey });

  const problems: string[] = [];
  const groups = await TelegramGroup.find({ _id: { $in: sel.channels.map((c) => c._id) } }).lean();
  for (const g of groups) {
    const old = await TrackingLink.findOne({ partnerId: partner._id, channelId: g._id, kind: "invite", inviteUrl: { $ne: null } }).lean();
    // Made before the channel was last connected: the bot that made it may have left since.
    if (old && (old.inviteAt ?? old.createdAt) >= g.connectedAt) continue;
    const botKey = botKeyOf(g);
    try {
      if (!botKey) throw new Error("no bot");
      const invite = await callBot<{ invite_link: string }>(botKey, "createChatInviteLink", { chat_id: g.chatId, name: partner.slug.slice(0, 32) });
      const link = await ensureLink({ ...base, kind: "invite", channelId: g._id });
      await TrackingLink.updateOne({ _id: link._id }, { $set: { inviteUrl: invite.invite_link, inviteAt: new Date() } });
    } catch {
      problems.push(`${g.title || g.chatId}: no invite link. Give the bot the "Invite users" right in the channel and try again.`);
    }
  }
  return json({ ok: true, problems });
});
