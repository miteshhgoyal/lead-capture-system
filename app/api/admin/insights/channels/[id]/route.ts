import { isId, scoped } from "@/lib/admin-route";
import { dayOf, eachDay, parseRange } from "@/lib/app-time";
import { fail, json } from "@/lib/http";
import { channelReports, selectScope } from "@/lib/insights";
import { ChannelDay, ChannelMember, ChannelPost, PostDay } from "@/lib/models/ChannelStats";
import { tableResponse } from "@/lib/tables";

/**
 * One channel. Default: numbers and the daily history.
 * ?view=posts  its posts (table, CSV)      ?view=post&post=<message id>  one post's daily history
 */
export const GET = scoped<{ id: string }>(async ({ sp, scope, params }) => {
  if (!isId(params.id)) return fail(404, "Channel not found");
  const sel = await selectScope(scope, { subadmin: "", partner: "", channel: params.id, source: "" }, { inactiveChannels: true });
  const channel = sel.channels[0];
  if (!channel) return fail(404, "Channel not found");
  const { range, previous } = parseRange(sp);
  const at = { $gte: range.start, $lt: range.end };

  if (sp.get("view") === "post") {
    const messageId = Number(sp.get("post"));
    if (!Number.isInteger(messageId)) return fail(400, "Unknown post");
    const days = await PostDay.find({ channelId: channel._id, messageId }).sort({ day: 1 }).limit(400).lean();
    return json({ ok: true, days: days.map((d) => ({ day: d.day, views: d.views, forwards: d.forwards, reactions: d.reactions })) });
  }

  if (sp.get("view") === "posts") {
    const posts = await ChannelPost.find({ channelId: channel._id, postedAt: at } as never).sort({ postedAt: -1 }).limit(5000).lean();
    const rate = (p: (typeof posts)[number]) => (p.views && p.reactions !== null && p.forwards !== null ? Math.round(((p.reactions + p.forwards) / p.views) * 1000) / 10 : null);
    const rows = posts.map((p) => ({
      id: p.messageId, text: p.text, postedAt: p.postedAt.toISOString(), views: p.views ?? null, reactions: p.reactions ?? null, forwards: p.forwards ?? null, engagementRate: rate(p),
      reactionList: (p.reactionList ?? []).map((r) => ({ emoji: r.emoji, count: r.count })), url: channel.username ? `https://t.me/${channel.username}/${p.messageId}` : null,
    }));
    return tableResponse(rows, sp, {
      search: (r) => [r.text],
      defaultSort: "postedAt",
      sort: { postedAt: (r) => r.postedAt, views: (r) => r.views, reactions: (r) => r.reactions, forwards: (r) => r.forwards, engagementRate: (r) => r.engagementRate },
      csv: {
        name: `posts_${range.from}_${range.to}`,
        columns: [["Posted", (r) => r.postedAt], ["Text", (r) => r.text], ["Views", (r) => r.views], ["Reactions", (r) => r.reactions], ["Forwards", (r) => r.forwards], ["Engagement rate %", (r) => r.engagementRate], ["Link", (r) => r.url]],
      },
    });
  }

  const [report, days, moves] = await Promise.all([
    channelReports(scope, sel, range, previous),
    ChannelDay.find({ channelId: channel._id, day: { $gte: range.from, $lte: range.to } }).lean(),
    ChannelMember.find({ channelId: channel._id, $or: [{ joinedAt: at }, { leftAt: at }] } as never).select("joinedAt leftAt").lean(),
  ]);
  const byDay = new Map(days.map((d) => [d.day, d]));
  const count = new Map<string, { joins: number; leaves: number }>();
  const bump = (when: Date | null, k: "joins" | "leaves") => {
    if (!when || when < range.start || when >= range.end) return;
    const c = count.get(dayOf(when)) ?? { joins: 0, leaves: 0 };
    c[k]++;
    count.set(dayOf(when), c);
  };
  for (const m of moves) {
    bump(m.joinedAt, "joins");
    bump(m.leftAt, "leaves");
  }
  const since = channel.joinsTrackedSince ? dayOf(channel.joinsTrackedSince) : null;
  const today = dayOf(Date.now());
  return json({
    ok: true,
    channel: { ...report[0], active: channel.active, joinsTrackedSince: channel.joinsTrackedSince?.toISOString() ?? null },
    range: { from: range.from, to: range.to },
    previousRange: { from: previous.from, to: previous.to },
    days: eachDay(range).filter((d) => d <= today).map((day) => {
      const d = byDay.get(day);
      const official = d?.joins !== null && d?.joins !== undefined;
      const tracked = !!since && day >= since;
      return {
        day, followers: d?.followers ?? null, views: d?.views ?? null,
        joins: official ? d!.joins : tracked ? (count.get(day)?.joins ?? 0) : null,
        leaves: official ? d!.leaves : tracked ? (count.get(day)?.leaves ?? 0) : null,
      };
    }),
  });
}, { cacheSeconds: 30 });
