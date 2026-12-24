/**
 * Numbers for the overview, channel analytics and partner comparison. Always limited to a scope.
 * null means "Telegram did not tell us" and is shown as "not available"; it is never replaced by 0.
 */
import { isValidObjectId, Types } from "mongoose";
import { APP_TZ, dayOf, eachDay, type DayRange } from "./app-time";
import { ownerKeyOf, partnerFilter, scopeIds, sourceOf, type AdminScope } from "./admin-scope";
import { dbConnect } from "./db";
import { ChannelDay, ChannelMember, ChannelPost } from "./models/ChannelStats";
import { Delivery } from "./models/Delivery";
import { Lead } from "./models/Lead";
import { MessageRecipient, TelegramMessage, TelegramSubscriber } from "./models/Messaging";
import { Partner, type IPartner } from "./models/Partner";
import { TelegramGroup, type ITelegramGroup } from "./models/TelegramGroup";
import { BynixSignup, LinkClick } from "./models/Tracking";
import { qualityScore, type Quality } from "./quality";

export interface InsightFilters {
  /** Sub-admin id. */
  subadmin: string;
  partner: string;
  channel: string;
  /** subadmin | admin | self */
  source: string;
}
export const readFilters = (sp: URLSearchParams): InsightFilters => {
  const get = (k: string) => (sp.get(k) ?? "").trim().slice(0, 40);
  return { subadmin: get("subadmin"), partner: get("partner"), channel: get("channel"), source: get("source") };
};

type PartnerRow = Pick<IPartner, "_id" | "name" | "slug" | "isActive" | "createdAt" | "createdBy" | "createdByAdminId" | "bynix"> & { ownerKey: string };
type ChannelRow = Pick<ITelegramGroup, "_id" | "chatId" | "title" | "username" | "partnerId" | "ownerAdminId" | "active" | "isPrimary" | "joinsTrackedSince" | "statsSyncedAt" | "statsError" | "connectedAt"> & { ownerKey: string };

export interface Selection {
  partners: PartnerRow[];
  channels: ChannelRow[];
  /** A partner / sub-admin / source / channel filter is set. */
  filtered: boolean;
}

/** Partners and channels in scope that match the filters. Ids outside the scope simply match nothing. */
export async function selectScope(scope: AdminScope, f: InsightFilters, opts: { inactiveChannels?: boolean } = {}): Promise<Selection> {
  await dbConnect();
  const teamIds = new Set(scope.team.map((m) => m.id));
  const rows = await Partner.find(partnerFilter(scope)).select("name slug isActive createdAt createdBy createdByAdminId bynix").sort({ createdAt: -1 }).lean();
  const keyOk = (key: string) => (!f.subadmin || key === f.subadmin) && (!f.source || sourceOf(key) === f.source);
  let partners = rows.map((p) => ({ ...p, ownerKey: ownerKeyOf(p, teamIds) }) as PartnerRow).filter((p) => keyOk(p.ownerKey) && (!f.partner || String(p._id) === f.partner));

  const byId = new Map(partners.map((p) => [String(p._id), p]));
  const mine = scope.all ? { partnerId: null } : { partnerId: null, ownerAdminId: { $in: scopeIds(scope) } };
  const groups = await TelegramGroup.find({
    chatType: "channel",
    ...(opts.inactiveChannels ? {} : { active: true }),
    ...(f.channel ? { _id: isValidObjectId(f.channel) ? new Types.ObjectId(f.channel) : null } : {}),
    $or: [{ partnerId: { $in: partners.map((p) => p._id) } }, ...(f.partner ? [] : [mine])],
  } as never)
    .select("chatId title username partnerId ownerAdminId active isPrimary joinsTrackedSince statsSyncedAt statsError connectedAt")
    .sort({ isPrimary: -1, connectedAt: -1 })
    .lean();
  const channels = (groups as unknown as ITelegramGroup[])
    .map((g) => ({ ...g, ownerKey: g.partnerId ? (byId.get(String(g.partnerId))?.ownerKey ?? "") : g.ownerAdminId ? String(g.ownerAdminId) : "admin" }) as ChannelRow)
    .filter((g) => g.ownerKey && keyOk(g.ownerKey));
  if (f.channel) {
    const keep = new Set(channels.map((c) => String(c.partnerId ?? "")));
    partners = partners.filter((p) => keep.has(String(p._id)));
  }
  return { partners, channels, filtered: !!(f.subadmin || f.partner || f.channel || f.source) };
}

/** Name of a partner group ("admin", "self" or a sub-admin id). */
export function groupName(scope: AdminScope, key: string): string {
  if (key === "admin") return "Admin";
  if (key === "self") return "Self-registered";
  return scope.team.find((m) => m.id === key)?.name ?? "";
}

const pct = (a: number | null, b: number | null): number | null => (a === null || !b ? null : Math.round((a / b) * 1000) / 10);
/** Sum of what is known; null when nothing is. */
const sumKnown = (list: (number | null)[]): number | null => {
  const known = list.filter((v): v is number => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) : null;
};

export interface Retention {
  /** Members who joined in the range and long enough ago to tell. */
  joined: number;
  stayed: number;
  percent: number | null;
}
export interface ChannelStats {
  followers: number | null;
  /** Day of the follower snapshot. */
  followersDay: string | null;
  growth: number | null;
  /** The snapshot growth is measured from. */
  growthSince: string | null;
  joins: number | null;
  leaves: number | null;
  posts: number | null;
  views: number | null;
  avgViews: number | null;
  reactions: number | null;
  forwards: number | null;
  engagementRate: number | null;
  viewRate: number | null;
  reactionRate: number | null;
  retention: { d1: Retention; d7: Retention; d30: Retention };
}

interface PostAgg {
  posts: number;
  views: number | null;
  viewed: number;
  reactions: number | null;
  forwards: number | null;
  /** Only posts with views count towards rates. */
  engaged: number;
  engagedViews: number;
  reacted: number;
  reactedViews: number;
}
const DAY = 86_400_000;

/** Raw per-channel figures; `combine` turns one or several of them into rates, so sums are never averages of averages. */
interface RawChannel extends PostAgg {
  hasPostData: boolean;
  followers: number | null;
  followersDay: string | null;
  growth: number | null;
  growthSince: string | null;
  joins: number | null;
  leaves: number | null;
  retention: { joined: number; stayed: number }[];
}

export async function rawChannelStats(channels: ChannelRow[], range: DayRange, now = new Date()): Promise<Map<string, RawChannel>> {
  const ids = channels.map((c) => c._id);
  const out = new Map<string, RawChannel>();
  if (!ids.length) return out;
  const inRange = { $gte: range.start, $lt: range.end };
  const known = { channelId: { $in: ids }, followers: { $ne: null } };
  type Snap = { _id: unknown; day: string; followers: number };
  const pick = { _id: "$channelId", day: { $first: "$day" }, followers: { $first: "$followers" } };
  const [last, before, firstIn, days, joins, leaves, posts, kept] = await Promise.all([
    ChannelDay.aggregate<Snap>([{ $match: { ...known, day: { $lte: range.to } } }, { $sort: { day: -1 } }, { $group: pick }]),
    ChannelDay.aggregate<Snap>([{ $match: { ...known, day: { $lt: range.from } } }, { $sort: { day: -1 } }, { $group: pick }]),
    ChannelDay.aggregate<Snap>([{ $match: { ...known, day: { $gte: range.from, $lte: range.to } } }, { $sort: { day: 1 } }, { $group: pick }]),
    ChannelDay.find({ channelId: { $in: ids }, day: { $gte: range.from, $lte: range.to }, joins: { $ne: null } }).select("channelId day joins leaves").lean(),
    ChannelMember.find({ channelId: { $in: ids }, joinedAt: inRange } as never).select("channelId joinedAt").lean(),
    ChannelMember.find({ channelId: { $in: ids }, leftAt: inRange } as never).select("channelId leftAt").lean(),
    ChannelPost.aggregate<PostAgg & { _id: unknown }>([
      { $match: { channelId: { $in: ids }, postedAt: inRange } },
      {
        $group: {
          _id: "$channelId",
          posts: { $sum: 1 },
          views: { $sum: "$views" },
          viewed: { $sum: { $cond: [{ $isNumber: "$views" }, 1, 0] } },
          reactions: { $sum: "$reactions" },
          reactionsKnown: { $sum: { $cond: [{ $isNumber: "$reactions" }, 1, 0] } },
          forwards: { $sum: "$forwards" },
          forwardsKnown: { $sum: { $cond: [{ $isNumber: "$forwards" }, 1, 0] } },
          engaged: { $sum: { $cond: [{ $and: [{ $isNumber: "$views" }, { $isNumber: "$reactions" }, { $isNumber: "$forwards" }] }, { $add: ["$reactions", "$forwards"] }, 0] } },
          engagedViews: { $sum: { $cond: [{ $and: [{ $isNumber: "$views" }, { $isNumber: "$reactions" }, { $isNumber: "$forwards" }] }, "$views", 0] } },
          reacted: { $sum: { $cond: [{ $and: [{ $isNumber: "$views" }, { $isNumber: "$reactions" }] }, "$reactions", 0] } },
          reactedViews: { $sum: { $cond: [{ $and: [{ $isNumber: "$views" }, { $isNumber: "$reactions" }] }, "$views", 0] } },
        },
      },
      {
        $set: {
          views: { $cond: ["$viewed", "$views", null] },
          reactions: { $cond: ["$reactionsKnown", "$reactions", null] },
          forwards: { $cond: ["$forwardsKnown", "$forwards", null] },
        },
      },
    ]),
    Promise.all(
      [1, 7, 30].map((n) =>
        ChannelMember.aggregate<{ _id: unknown; joined: number; stayed: number }>([
          { $match: { channelId: { $in: ids }, joinedAt: { $gte: range.start, $lt: new Date(Math.min(range.end.getTime(), now.getTime() - n * DAY)) } } },
          { $group: { _id: "$channelId", joined: { $sum: 1 }, stayed: { $sum: { $cond: [{ $or: [{ $eq: [{ $ifNull: ["$leftAt", null] }, null] }, { $gte: [{ $subtract: ["$leftAt", "$joinedAt"] }, n * DAY] }] }, 1, 0] } } } },
        ])
      )
    ),
  ]);
  const map = <T extends { _id: unknown }>(rows: T[]) => new Map(rows.map((r) => [String(r._id), r]));
  const [lastM, beforeM, firstM, postM] = [map(last), map(before), map(firstIn), map(posts)];
  const keptM = kept.map(map);
  const official = new Map(days.map((d) => [`${d.channelId}|${d.day}`, d]));
  const tally = (rows: { channelId: Types.ObjectId; when: Date | null }[]) => {
    const m = new Map<string, number>();
    for (const r of rows) if (r.when) m.set(`${r.channelId}|${dayOf(r.when)}`, (m.get(`${r.channelId}|${dayOf(r.when)}`) ?? 0) + 1);
    return m;
  };
  const joinM = tally(joins.map((j) => ({ channelId: j.channelId, when: j.joinedAt })));
  const leaveM = tally(leaves.map((l) => ({ channelId: l.channelId, when: l.leftAt })));
  const today = dayOf(now);
  const rangeDays = eachDay(range).filter((d) => d <= today);

  for (const c of channels) {
    const id = String(c._id);
    const end = lastM.get(id);
    const start = beforeM.get(id) ?? firstM.get(id);
    const grown = end && start && start.day < end.day ? end.followers - start.followers : null;
    const since = c.joinsTrackedSince ? dayOf(c.joinsTrackedSince) : null;
    const perDay = rangeDays.map((d) => {
      const o = official.get(`${id}|${d}`);
      if (o) return { j: o.joins, l: o.leaves };
      // Tracked by a bot from that day on: no event means nobody joined.
      return since && d >= since ? { j: joinM.get(`${id}|${d}`) ?? 0, l: leaveM.get(`${id}|${d}`) ?? 0 } : { j: null, l: null };
    });
    const p = postM.get(id);
    out.set(id, {
      posts: p?.posts ?? 0, views: p?.views ?? null, viewed: p?.viewed ?? 0, reactions: p?.reactions ?? null, forwards: p?.forwards ?? null,
      engaged: p?.engaged ?? 0, engagedViews: p?.engagedViews ?? 0, reacted: p?.reacted ?? 0, reactedViews: p?.reactedViews ?? 0,
      hasPostData: !!p || !!c.statsSyncedAt || !!since,
      followers: end?.followers ?? null, followersDay: end?.day ?? null,
      growth: grown, growthSince: grown === null ? null : start!.day,
      joins: sumKnown(perDay.map((d) => d.j)), leaves: sumKnown(perDay.map((d) => d.l)),
      retention: keptM.map((m) => ({ joined: m.get(id)?.joined ?? 0, stayed: m.get(id)?.stayed ?? 0 })),
    });
  }
  return out;
}

export function combine(list: RawChannel[]): ChannelStats {
  const n = (k: "engaged" | "engagedViews" | "reacted" | "reactedViews" | "viewed") => list.reduce((t, c) => t + c[k], 0);
  const views = sumKnown(list.map((c) => c.views));
  const viewed = n("viewed");
  // Views per follower needs both numbers from the same channels.
  const both = list.filter((c) => c.viewed > 0 && c.followers);
  const expected = both.reduce((t, c) => t + c.followers! * c.viewed, 0);
  const keep = (i: number): Retention => {
    const joined = list.reduce((t, c) => t + (c.retention[i]?.joined ?? 0), 0);
    const stayed = list.reduce((t, c) => t + (c.retention[i]?.stayed ?? 0), 0);
    return { joined, stayed, percent: pct(stayed, joined) };
  };
  const since = list.map((c) => c.growthSince).filter((d): d is string => !!d).sort();
  const snaps = list.map((c) => c.followersDay).filter((d): d is string => !!d).sort();
  return {
    followers: sumKnown(list.map((c) => c.followers)),
    followersDay: snaps[0] ?? null,
    growth: sumKnown(list.map((c) => c.growth)),
    growthSince: since[since.length - 1] ?? null,
    joins: sumKnown(list.map((c) => c.joins)),
    leaves: sumKnown(list.map((c) => c.leaves)),
    posts: sumKnown(list.map((c) => (c.hasPostData ? c.posts : null))),
    views,
    avgViews: views === null || !viewed ? null : Math.round(views / viewed),
    reactions: sumKnown(list.map((c) => c.reactions)),
    forwards: sumKnown(list.map((c) => c.forwards)),
    engagementRate: pct(n("engaged"), n("engagedViews")),
    reactionRate: pct(n("reacted"), n("reactedViews")),
    viewRate: pct(both.reduce((t, c) => t + (c.views ?? 0), 0), expected),
    retention: { d1: keep(0), d7: keep(1), d30: keep(2) },
  };
}

export interface Traffic {
  clicks: number;
  uniqueClicks: number;
  bynixClicks: number;
  /** All registrations of the partner; for a channel: those that came through its links. */
  signups: number;
  /** Registrations that came through a tracking link. */
  trackedSignups: number;
  bynixSignups: number;
}
export const noTraffic = (): Traffic => ({ clicks: 0, uniqueClicks: 0, bynixClicks: 0, signups: 0, trackedSignups: 0, bynixSignups: 0 });

/** `slugs` (partners only): registrations are stored under the partner's page address. */
export async function traffic(by: "partnerId" | "channelId", ids: Types.ObjectId[], range: DayRange, slugs?: Map<string, string>): Promise<Map<string, Traffic>> {
  const at = { $gte: range.start, $lt: range.end };
  const leadKey = slugs ? "partnerSlug" : "trackingChannelId";
  const [clicks, leads, bynix] = await Promise.all([
    LinkClick.aggregate<{ _id: unknown; clicks: number; unique: number; bynix: number }>([
      { $match: { [by]: { $in: ids }, at } },
      { $group: { _id: { k: `$${by}`, v: "$visitor" }, n: { $sum: 1 }, b: { $sum: { $cond: [{ $eq: ["$kind", "bynix"] }, 1, 0] } } } },
      { $group: { _id: "$_id.k", clicks: { $sum: "$n" }, unique: { $sum: 1 }, bynix: { $sum: "$b" } } },
    ]),
    Lead.aggregate<{ _id: unknown; n: number; tracked: number }>([
      { $match: { [leadKey]: { $in: slugs ? [...slugs.keys()] : ids }, createdAt: at } },
      { $group: { _id: `$${leadKey}`, n: { $sum: 1 }, tracked: { $sum: { $cond: [{ $ifNull: ["$trackingLinkId", false] }, 1, 0] } } } },
    ]),
    BynixSignup.aggregate<{ _id: unknown; n: number }>([{ $match: { [by]: { $in: ids }, at } }, { $group: { _id: `$${by}`, n: { $sum: 1 } } }]),
  ]);
  const out = new Map<string, Traffic>(ids.map((id) => [String(id), noTraffic()]));
  for (const c of clicks) Object.assign(out.get(String(c._id))!, { clicks: c.clicks, uniqueClicks: c.unique, bynixClicks: c.bynix });
  for (const l of leads) Object.assign(out.get(slugs?.get(String(l._id)) ?? String(l._id))!, { signups: l.n, trackedSignups: l.tracked });
  for (const b of bynix) out.get(String(b._id))!.bynixSignups = b.n;
  return out;
}

export function scoreOf(s: ChannelStats, t: Traffic): Quality {
  return qualityScore({
    retention7: s.retention.d7.percent,
    viewRate: s.viewRate,
    reactionRate: s.reactionRate,
    // No clicks at all usually means the links are not in use yet: that is "no data", not a bad score.
    clickRate: t.uniqueClicks ? pct(t.uniqueClicks, s.followers) : null,
    signupRate: t.uniqueClicks ? pct(t.trackedSignups, t.uniqueClicks) : null,
  });
}

export interface ChannelReport extends ChannelStats, Traffic {
  id: string;
  title: string;
  username: string | null;
  partnerId: string;
  partner: string;
  owner: string;
  isPrimary: boolean;
  syncedAt: string | null;
  problem: string | null;
  quality: Quality;
  previous: { followers: number | null; growth: number | null; views: number | null; uniqueClicks: number; signups: number; engagementRate: number | null };
}

export async function channelReports(scope: AdminScope, sel: Selection, range: DayRange, previous: DayRange): Promise<ChannelReport[]> {
  const ids = sel.channels.map((c) => c._id);
  const [now, prev, t, tPrev] = await Promise.all([rawChannelStats(sel.channels, range), rawChannelStats(sel.channels, previous), traffic("channelId", ids, range), traffic("channelId", ids, previous)]);
  const names = new Map(sel.partners.map((p) => [String(p._id), p.name]));
  return sel.channels.map((c) => {
    const id = String(c._id);
    const stats = combine([now.get(id)!]);
    const before = combine([prev.get(id)!]);
    const tr = t.get(id)!;
    return {
      id, title: c.title || c.chatId, username: c.username ?? null, partnerId: c.partnerId ? String(c.partnerId) : "",
      partner: c.partnerId ? (names.get(String(c.partnerId)) ?? "") : "", owner: groupName(scope, c.ownerKey), isPrimary: !!c.isPrimary,
      syncedAt: c.statsSyncedAt?.toISOString() ?? null, problem: c.statsError ?? null,
      ...stats, ...tr, quality: scoreOf(stats, tr),
      previous: { followers: before.followers, growth: before.growth, views: before.views, engagementRate: before.engagementRate, uniqueClicks: tPrev.get(id)!.uniqueClicks, signups: tPrev.get(id)!.signups },
    };
  });
}

export interface PartnerReport extends ChannelStats, Traffic {
  id: string;
  name: string;
  slug: string;
  owner: string;
  source: string;
  isActive: boolean;
  joinedAt: string;
  channels: number;
  /** Channels with a follower count, when some have none. */
  channelsWithData: number;
  quality: Quality;
  previous: { followers: number | null; views: number | null; uniqueClicks: number; signups: number };
}

export async function partnerReports(scope: AdminScope, sel: Selection, range: DayRange, previous: DayRange): Promise<PartnerReport[]> {
  const ids = sel.partners.map((p) => p._id);
  const slugs = new Map(sel.partners.map((p) => [p.slug, String(p._id)]));
  const [now, prev, t, tPrev] = await Promise.all([rawChannelStats(sel.channels, range), rawChannelStats(sel.channels, previous), traffic("partnerId", ids, range, slugs), traffic("partnerId", ids, previous, slugs)]);
  const byPartner = new Map<string, string[]>();
  for (const c of sel.channels) if (c.partnerId) byPartner.set(String(c.partnerId), [...(byPartner.get(String(c.partnerId)) ?? []), String(c._id)]);
  return sel.partners.map((p) => {
    const id = String(p._id);
    const mine = byPartner.get(id) ?? [];
    const raw = mine.map((c) => now.get(c)!);
    const stats = combine(raw);
    const before = combine(mine.map((c) => prev.get(c)!));
    const tr = t.get(id)!;
    return {
      id, name: p.name, slug: p.slug, owner: groupName(scope, p.ownerKey), source: sourceOf(p.ownerKey), isActive: p.isActive !== false,
      joinedAt: p.createdAt.toISOString(), channels: mine.length, channelsWithData: raw.filter((r) => r.followers !== null).length,
      ...stats, ...tr, quality: scoreOf(stats, tr),
      previous: { followers: before.followers, views: before.views, uniqueClicks: tPrev.get(id)!.uniqueClicks, signups: tPrev.get(id)!.signups },
    };
  });
}

// ---------------------------------------------------------------- overview

export interface Period {
  newPartners: number;
  signups: number;
  clicks: number;
  uniqueClicks: number;
  bynixClicks: number;
  /** null with a channel filter: accounts are not tied to a channel. */
  bynixSignups: number | null;
  messagesSent: number;
  messagesFailed: number;
  newSubscribers: number;
  followers: number | null;
  growth: number | null;
  joins: number | null;
  leaves: number | null;
  views: number | null;
}

/** Clicks and Bynix sign-ups that belong to the selection, including links a sub-admin made without a partner. */
function ownedMatch(scope: AdminScope, sel: Selection, f: InsightFilters): Record<string, unknown> {
  if (f.channel) return { channelId: { $in: sel.channels.map((c) => c._id) } };
  if (scope.all && !sel.filtered) return {};
  const or: Record<string, unknown>[] = [{ partnerId: { $in: sel.partners.map((p) => p._id) } }];
  if (!f.partner && !f.source) {
    const owners = f.subadmin ? scopeIds(scope).filter((id) => String(id) === f.subadmin) : scopeIds(scope);
    or.push({ partnerId: null, ownerAdminId: { $in: owners } });
  }
  return { $or: or };
}

export async function periodTotals(scope: AdminScope, sel: Selection, f: InsightFilters, range: DayRange): Promise<Period> {
  const at = { $gte: range.start, $lt: range.end };
  const pids = sel.partners.map((p) => p._id);
  const everything = scope.all && !sel.filtered;
  const owned = ownedMatch(scope, sel, f);
  const leadMatch = f.channel ? { trackingChannelId: { $in: sel.channels.map((c) => c._id) } } : everything ? {} : { partnerSlug: { $in: sel.partners.map((p) => p.slug) } };
  const sentMatch = f.channel
    ? { channelId: { $in: sel.channels.map((c) => c._id) } }
    : everything
      ? {}
      : { $or: [{ partnerId: { $in: pids } }, ...(f.partner ? [] : [{ partnerId: null, ownerKey: { $in: f.subadmin ? [f.subadmin] : [...new Set(sel.channels.map((c) => c.ownerKey).concat(f.source ? [] : scope.team.map((m) => m.id)))] } }])] };
  const deliveryMatch = f.channel ? { groupId: { $in: sel.channels.map((c) => c._id) } } : everything ? {} : { partnerId: { $in: pids } };
  const team = f.subadmin ? [f.subadmin] : scope.team.map((m) => m.id);
  const bynixMatch = everything ? {} : { $or: [{ partnerId: { $in: pids } }, ...(f.partner || f.source ? [] : [{ partnerId: null, linkOwner: { $in: team } }])] };

  const [clicks, signups, bynixSignups, sent, failed, dSent, dFailed, subs, raw] = await Promise.all([
    LinkClick.aggregate<{ clicks: number; unique: number; bynix: number }>([
      { $match: { ...owned, at } },
      { $group: { _id: "$visitor", n: { $sum: 1 }, b: { $sum: { $cond: [{ $eq: ["$kind", "bynix"] }, 1, 0] } } } },
      { $group: { _id: null, clicks: { $sum: "$n" }, unique: { $sum: 1 }, bynix: { $sum: "$b" } } },
    ]),
    Lead.countDocuments({ ...leadMatch, createdAt: at } as never),
    // Accounts are confirmed by the user, not per channel.
    f.channel ? null : BynixSignup.countDocuments({ ...bynixMatch, at } as never),
    MessageRecipient.countDocuments({ ...sentMatch, status: "sent", sentAt: at } as never),
    failedRecipients(sentMatch, range),
    Delivery.countDocuments({ ...deliveryMatch, status: "sent", sentAt: at } as never),
    Delivery.countDocuments({ ...deliveryMatch, status: "failed", updatedAt: at } as never),
    f.channel ? 0 : TelegramSubscriber.countDocuments({ ...(everything ? {} : owned), startedAt: at } as never),
    rawChannelStats(sel.channels, range),
  ]);
  const stats = combine([...raw.values()]);
  return {
    newPartners: sel.partners.filter((p) => p.createdAt >= range.start && p.createdAt < range.end).length,
    signups, clicks: clicks[0]?.clicks ?? 0, uniqueClicks: clicks[0]?.unique ?? 0, bynixClicks: clicks[0]?.bynix ?? 0, bynixSignups,
    messagesSent: sent + dSent, messagesFailed: failed + dFailed, newSubscribers: subs,
    followers: stats.followers, growth: stats.growth, joins: stats.joins, leaves: stats.leaves, views: stats.views,
  };
}

/** Failed rows have no send time, so they count on the day their message went out. */
async function failedRecipients(match: Record<string, unknown>, range: DayRange): Promise<number> {
  const messages = await TelegramMessage.find({ startedAt: { $gte: range.start, $lt: range.end } }).distinct("_id");
  return messages.length ? MessageRecipient.countDocuments({ $and: [match, { messageId: { $in: messages } }, { status: { $in: ["failed", "blocked", "unconfirmed"] } }] } as never) : 0;
}

/** Subscribers a bot can still reach. */
export async function reachable(scope: AdminScope, sel: Selection, f: InsightFilters): Promise<{ active: number; blocked: number } | null> {
  if (f.channel) return null;
  const m = scope.all && !sel.filtered ? {} : ownedMatch(scope, sel, f);
  const [active, blocked] = await Promise.all([TelegramSubscriber.countDocuments({ ...m, status: "active" } as never), TelegramSubscriber.countDocuments({ ...m, status: "blocked" } as never)]);
  return { active, blocked };
}

export interface DayPoint {
  day: string;
  clicks: number;
  signups: number;
  followers: number | null;
}
export async function dailySeries(scope: AdminScope, sel: Selection, f: InsightFilters, range: DayRange): Promise<DayPoint[]> {
  const at = { $gte: range.start, $lt: range.end };
  const everything = scope.all && !sel.filtered;
  const cids = sel.channels.map((c) => c._id);
  const leadMatch = f.channel ? { trackingChannelId: { $in: cids } } : everything ? {} : { partnerSlug: { $in: sel.partners.map((p) => p.slug) } };
  const dayExpr = (field: string) => ({ $dateToString: { date: field, format: "%Y-%m-%d", timezone: APP_TZ } });
  const [clicks, leads, snaps] = await Promise.all([
    LinkClick.aggregate<{ _id: string; n: number }>([{ $match: { ...ownedMatch(scope, sel, f), at } }, { $group: { _id: dayExpr("$at"), n: { $sum: 1 } } }]),
    Lead.aggregate<{ _id: string; n: number }>([{ $match: { ...leadMatch, createdAt: at } }, { $group: { _id: dayExpr("$createdAt"), n: { $sum: 1 } } }]),
    ChannelDay.aggregate<{ _id: string; n: number; k: number }>([
      { $match: { channelId: { $in: cids }, day: { $gte: range.from, $lte: range.to }, followers: { $ne: null } } },
      { $group: { _id: "$day", n: { $sum: "$followers" }, k: { $sum: 1 } } },
    ]),
  ]);
  const c = new Map(clicks.map((r) => [r._id, r.n]));
  const l = new Map(leads.map((r) => [r._id, r.n]));
  // A day where some channels have no snapshot would look like a drop: only days as complete as the best one count.
  const full = Math.max(0, ...snaps.map((s) => s.k));
  const s = new Map(snaps.filter((x) => x.k === full).map((r) => [r._id, r.n]));
  const today = dayOf(Date.now());
  return eachDay(range).filter((d) => d <= today).map((day) => ({ day, clicks: c.get(day) ?? 0, signups: l.get(day) ?? 0, followers: s.get(day) ?? null }));
}

/** "+12%" against the previous period; null when there is nothing to compare with. */
export const change = (now: number | null, before: number | null): number | null =>
  now === null || before === null || before === 0 ? null : Math.round(((now - before) / Math.abs(before)) * 1000) / 10;
