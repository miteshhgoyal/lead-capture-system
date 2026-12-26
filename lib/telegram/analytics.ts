/**
 * The Telegram dashboard: audience and views over the channels broadcasts reach.
 * As everywhere in the panels, null means "Telegram did not tell us" and is never shown as 0.
 */
import { APP_TZ, dayOf, eachDay, type DayRange } from "@/lib/app-time";
import { dbConnect } from "@/lib/db";
import { combine, rawChannelStats, type ChannelStats } from "@/lib/insights";
import { Broadcast } from "@/lib/models/Broadcast";
import { ChannelDay, ChannelPost } from "@/lib/models/ChannelStats";
import { Delivery } from "@/lib/models/Delivery";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { broadcastTargets } from "./deliveries";

const BROADCAST_ROWS = 20;

export interface AudienceDay {
  day: string;
  followers: number | null;
  views: number | null;
  posts: number;
}
export interface BroadcastViews {
  id: string;
  text: string;
  sentAt: string;
  channels: number;
  /** Channels whose view count is known. */
  measured: number;
  views: number | null;
  reactions: number | null;
  forwards: number | null;
}
export interface ChannelViews {
  id: string;
  title: string;
  partner: string;
  followers: number | null;
  growth: number | null;
  posts: number | null;
  views: number | null;
  avgViews: number | null;
}
export interface TelegramAnalytics {
  range: { from: string; to: string };
  channels: number;
  partners: number;
  /** Channels that have a follower count; fewer than `channels` means the total is partial. */
  counted: number;
  totals: ChannelStats;
  series: AudienceDay[];
  broadcasts: BroadcastViews[];
  channelRows: ChannelViews[];
}

const sumKnown = (list: (number | null | undefined)[]): number | null => {
  const known = list.filter((v): v is number => typeof v === "number");
  return known.length ? known.reduce((a, b) => a + b, 0) : null;
};

/** Total audience per day: each channel keeps its last known count until a newer one arrives. */
async function audienceSeries(ids: unknown[], range: DayRange): Promise<AudienceDay[]> {
  const known = { channelId: { $in: ids }, followers: { $ne: null } };
  const [before, within, posts] = await Promise.all([
    ChannelDay.aggregate<{ _id: unknown; followers: number }>([
      { $match: { ...known, day: { $lt: range.from } } },
      { $sort: { day: -1 } },
      { $group: { _id: "$channelId", followers: { $first: "$followers" } } },
    ]),
    ChannelDay.find({ ...known, day: { $gte: range.from, $lte: range.to } } as never).select("channelId day followers").lean(),
    ChannelPost.aggregate<{ _id: string; views: number; viewed: number; posts: number }>([
      { $match: { channelId: { $in: ids }, postedAt: { $gte: range.start, $lt: range.end } } },
      {
        $group: {
          _id: { $dateToString: { date: "$postedAt", format: "%Y-%m-%d", timezone: APP_TZ } },
          views: { $sum: "$views" },
          viewed: { $sum: { $cond: [{ $isNumber: "$views" }, 1, 0] } },
          posts: { $sum: 1 },
        },
      },
    ]),
  ]);
  const latest = new Map(before.map((r) => [String(r._id), r.followers]));
  const byDay = new Map<string, { channel: string; followers: number }[]>();
  for (const r of within) byDay.set(r.day, [...(byDay.get(r.day) ?? []), { channel: String(r.channelId), followers: r.followers as number }]);
  const postsByDay = new Map(posts.map((p) => [p._id, p]));
  const today = dayOf(Date.now());
  return eachDay(range)
    .filter((d) => d <= today)
    .map((day) => {
      for (const s of byDay.get(day) ?? []) latest.set(s.channel, s.followers);
      const p = postsByDay.get(day);
      return { day, followers: sumKnown([...latest.values()]), views: p?.viewed ? p.views : null, posts: p?.posts ?? 0 };
    });
}

/** Views of each recent broadcast: its sent copies matched to the channel posts Telegram reports on. */
async function broadcastViews(range: DayRange): Promise<BroadcastViews[]> {
  const sent = await Delivery.find({ status: "sent", sentAt: { $gte: range.start, $lt: range.end } } as never)
    .select("broadcastId groupId telegramMessageId sentAt")
    .sort({ sentAt: -1 })
    .limit(5000)
    .lean();
  const byBroadcast = new Map<string, typeof sent>();
  for (const d of sent) {
    const key = String(d.broadcastId);
    if (!byBroadcast.has(key) && byBroadcast.size >= BROADCAST_ROWS) continue;
    byBroadcast.set(key, [...(byBroadcast.get(key) ?? []), d]);
  }
  const rows = [...byBroadcast.values()].flat();
  if (!rows.length) return [];
  const [posts, broadcasts] = await Promise.all([
    ChannelPost.find({ channelId: { $in: rows.map((d) => d.groupId) }, messageId: { $in: rows.map((d) => d.telegramMessageId) } } as never)
      .select("channelId messageId views reactions forwards")
      .lean(),
    Broadcast.find({ _id: { $in: [...byBroadcast.keys()] } }).select("text").lean(),
  ]);
  const post = new Map(posts.map((p) => [`${p.channelId}|${p.messageId}`, p]));
  const text = new Map(broadcasts.map((b) => [String(b._id), b.text]));
  return [...byBroadcast].map(([id, list]) => {
    const found = list.map((d) => post.get(`${d.groupId}|${d.telegramMessageId}`));
    return {
      id,
      text: (text.get(id) ?? "").slice(0, 160),
      sentAt: list[0].sentAt!.toISOString(),
      channels: list.length,
      measured: found.filter((p) => typeof p?.views === "number").length,
      views: sumKnown(found.map((p) => p?.views)),
      reactions: sumKnown(found.map((p) => p?.reactions)),
      forwards: sumKnown(found.map((p) => p?.forwards)),
    };
  });
}

export async function telegramAnalytics(range: DayRange): Promise<TelegramAnalytics> {
  await dbConnect();
  const { targets, partners } = await broadcastTargets("all");
  const groups = await TelegramGroup.find({ _id: { $in: targets.map((t) => t._id) } })
    .select("title chatId partnerId joinsTrackedSince statsSyncedAt")
    .lean();
  const raw = await rawChannelStats(groups as unknown as Parameters<typeof rawChannelStats>[0], range);
  const [series, broadcasts] = await Promise.all([audienceSeries(groups.map((g) => g._id), range), broadcastViews(range)]);

  const channelRows = groups.map((g) => {
    const s = combine([raw.get(String(g._id))!]);
    return {
      id: String(g._id),
      title: g.title || g.chatId,
      partner: partners.get(String(g.partnerId))?.name ?? "",
      followers: s.followers,
      growth: s.growth,
      posts: s.posts,
      views: s.views,
      avgViews: s.avgViews,
    };
  });
  channelRows.sort((a, b) => (b.followers ?? -1) - (a.followers ?? -1));

  return {
    range: { from: range.from, to: range.to },
    channels: groups.length,
    partners: new Set(groups.map((g) => String(g.partnerId))).size,
    counted: channelRows.filter((c) => c.followers !== null).length,
    totals: combine([...raw.values()]),
    series,
    broadcasts,
    channelRows,
  };
}
