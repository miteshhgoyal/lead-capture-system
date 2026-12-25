import { scoped } from "@/lib/admin-route";
import { parseRange } from "@/lib/app-time";
import { channelReports, readFilters, selectScope } from "@/lib/insights";
import { tableResponse } from "@/lib/tables";

export const GET = scoped(async ({ sp, scope }) => {
  const { range, previous } = parseRange(sp);
  const sel = await selectScope(scope, readFilters(sp));
  const rows = await channelReports(scope, sel, range, previous);
  return tableResponse(rows, sp, {
    search: (r) => [r.title, r.username, r.partner, r.owner],
    defaultSort: "followers",
    sort: {
      title: (r) => r.title, partner: (r) => r.partner, followers: (r) => r.followers, growth: (r) => r.growth, joins: (r) => r.joins, leaves: (r) => r.leaves, views: (r) => r.views, reactions: (r) => r.reactions,
      forwards: (r) => r.forwards, engagementRate: (r) => r.engagementRate, clicks: (r) => r.uniqueClicks, signups: (r) => r.signups, score: (r) => r.quality.score,
    },
    csv: {
      name: `channels_${range.from}_${range.to}`,
      columns: [
        ["Channel", (r) => r.title], ["Username", (r) => (r.username ? `@${r.username}` : "").replace(/^@/, "")], ["Partner", (r) => r.partner], ["Belongs to", (r) => r.owner], ["Followers", (r) => r.followers], ["Follower snapshot", (r) => r.followersDay], ["Growth", (r) => r.growth], ["Growth since", (r) => r.growthSince],
        ["Joined", (r) => r.joins], ["Left", (r) => r.leaves], ["Posts", (r) => r.posts], ["Views", (r) => r.views], ["Avg views per post", (r) => r.avgViews], ["Reactions", (r) => r.reactions], ["Forwards", (r) => r.forwards], ["Engagement rate %", (r) => r.engagementRate],
        ["Views per follower %", (r) => r.viewRate], ["Stayed 1 day %", (r) => r.retention.d1.percent], ["Stayed 7 days %", (r) => r.retention.d7.percent], ["Stayed 30 days %", (r) => r.retention.d30.percent],
        ["Unique clicks", (r) => r.uniqueClicks], ["Registrations from its links", (r) => r.signups], ["Quality score", (r) => r.quality.score], ["Views last synced", (r) => r.syncedAt],
      ],
    },
  }, { range: { from: range.from, to: range.to }, previousRange: { from: previous.from, to: previous.to } });
}, { cacheSeconds: 30 });
