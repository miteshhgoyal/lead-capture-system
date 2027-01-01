import { fail, json } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { Delivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { channelUsername } from "@/lib/telegram/links";
import { isTeamChannel } from "@/lib/telegram/attach";

/**
 * Every connected Telegram chat with its partner, landing-page match and delivery stats.
 * ?status=active|inactive|all  ?type=channel|group|all  ?partnerId=  ?q= (title, @username, partner)
 */
export async function GET(req: Request): Promise<Response> {
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;
  await dbConnect();

  const url = new URL(req.url);
  const status = url.searchParams.get("status") ?? "active";
  const type = url.searchParams.get("type") ?? "all";
  const partnerId = url.searchParams.get("partnerId") ?? "";
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 100);

  const filter: Record<string, unknown> = {};
  if (status === "active") filter.active = true;
  else if (status === "inactive") filter.active = false;
  if (type === "channel") filter.chatType = "channel";
  else if (type === "group") filter.chatType = { $in: ["group", "supergroup"] };
  if (partnerId) {
    if (!/^[a-f0-9]{24}$/i.test(partnerId)) return fail(400, "Invalid partner");
    filter.partnerId = partnerId;
  }

  const groups = await TelegramGroup.find(filter).sort({ active: -1, lastSentAt: -1, connectedAt: -1 }).limit(1000).lean();
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const [partners, stats] = await Promise.all([
    Partner.find({ _id: { $in: groups.map((g) => g.partnerId ?? null) } }).select("name slug telegramLink isActive").lean(),
    Delivery.aggregate<{ _id: unknown; failed: number; pending: number; sent24h: number }>([
    { $match: { groupId: { $in: groups.map((g) => g._id) } } },
    {
      $group: {
        _id: "$groupId",
        failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $in: ["$status", ["generating", "pending_approval", "sending"]] }, 1, 0] } },
        sent24h: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "sent"] }, { $gte: ["$sentAt", dayAgo] }] }, 1, 0] } },
      },
    },
  ]),
  ]);
  const pById = new Map(partners.map((p) => [String(p._id), p]));
  const sById = new Map(stats.map((s) => [String(s._id), s]));

  let rows = groups.map((g) => {
    const p = pById.get(String(g.partnerId));
    const s = sById.get(String(g._id));
    const expected = channelUsername(p?.telegramLink);
    return {
      _id: String(g._id),
      chatId: g.chatId,
      title: g.title || g.chatId,
      username: g.username ?? null,
      chatType: g.chatType ?? "group",
      connectedVia: g.connectedVia ?? "bot",
      isPrimary: g.isPrimary ?? false,
      linkMatched: g.isPrimary ? (expected && g.username ? g.username === expected : (g.linkMatched ?? null)) : null,
      active: g.active,
      partnerId: g.partnerId ? String(g.partnerId) : "",
      partner: p?.name ?? (g.partnerId ? "(deleted partner)" : "(no partner: connected by a sub-admin)"),
      partnerSlug: p?.slug ?? "",
      partnerActive: p?.isActive ?? false,
      landingLink: p?.telegramLink ?? "",
      connectedAt: g.connectedAt.toISOString(),
      disconnectedAt: g.disconnectedAt?.toISOString() ?? null,
      disconnectReason: g.disconnectReason ?? null,
      sentCount: g.sentCount ?? 0,
      lastSentAt: g.lastSentAt?.toISOString() ?? null,
      lastSentText: g.lastSentText ?? null,
      managed: isTeamChannel(g),
      ownBot: g.platformBot === false,
      failed: s?.failed ?? 0,
      pending: s?.pending ?? 0,
      sent24h: s?.sent24h ?? 0,
    };
  });
  if (q) {
    rows = rows.filter((r) => r.title.toLowerCase().includes(q) || (r.username ?? "").includes(q.replace(/^@/, "")) || r.partner.toLowerCase().includes(q));
  }

  const active = rows.filter((r) => r.active);
  return json({
    ok: true,
    channels: rows,
    summary: {
      active: active.length,
      channels: active.filter((r) => r.chatType === "channel").length,
      legacyGroups: active.filter((r) => r.chatType !== "channel").length,
      partnersWithPrimary: new Set(active.filter((r) => r.isPrimary).map((r) => r.partnerId)).size,
      mismatched: active.filter((r) => r.isPrimary && r.linkMatched === false).length,
      lastSentAt: rows.reduce<string | null>((m, r) => (r.lastSentAt && (!m || r.lastSentAt > m) ? r.lastSentAt : m), null),
    },
  });
}
