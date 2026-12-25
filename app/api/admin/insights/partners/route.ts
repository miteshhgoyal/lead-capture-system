import { scoped } from "@/lib/admin-route";
import { parseRange } from "@/lib/app-time";
import { partnerReports, readFilters, selectScope } from "@/lib/insights";
import { tableResponse } from "@/lib/tables";

/** Partner comparison: combined numbers of all their channels. */
export const GET = scoped(async ({ sp, scope }) => {
  const { range, previous } = parseRange(sp);
  const sel = await selectScope(scope, readFilters(sp));
  const rows = await partnerReports(scope, sel, range, previous);
  return tableResponse(rows, sp, {
    search: (r) => [r.name, r.slug, r.owner],
    defaultSort: "signups",
    sort: {
      name: (r) => r.name, owner: (r) => r.owner, channels: (r) => r.channels, followers: (r) => r.followers, growth: (r) => r.growth, views: (r) => r.views, viewRate: (r) => r.viewRate,
      engagementRate: (r) => r.engagementRate, retention7: (r) => r.retention.d7.percent, clicks: (r) => r.uniqueClicks, signups: (r) => r.signups, bynixSignups: (r) => r.bynixSignups, score: (r) => r.quality.score,
    },
    csv: {
      name: `partners_${range.from}_${range.to}`,
      columns: [
        ["Partner", (r) => r.name], ["Page", (r) => r.slug], ["Belongs to", (r) => r.owner], ["Source", (r) => r.source], ["Channels", (r) => r.channels], ["Followers", (r) => r.followers], ["Growth", (r) => r.growth], ["Joined", (r) => r.joins], ["Left", (r) => r.leaves],
        ["Posts", (r) => r.posts], ["Views", (r) => r.views], ["Avg views per post", (r) => r.avgViews], ["Views per follower %", (r) => r.viewRate], ["Reactions", (r) => r.reactions], ["Reaction rate %", (r) => r.reactionRate], ["Forwards", (r) => r.forwards], ["Engagement rate %", (r) => r.engagementRate],
        ["Stayed 1 day %", (r) => r.retention.d1.percent], ["Stayed 7 days %", (r) => r.retention.d7.percent], ["Stayed 30 days %", (r) => r.retention.d30.percent], ["Clicks", (r) => r.clicks], ["Unique clicks", (r) => r.uniqueClicks], ["Bynix clicks", (r) => r.bynixClicks],
        ["Registrations", (r) => r.signups], ["Registrations from tracked links", (r) => r.trackedSignups], ["Bynix sign-ups", (r) => r.bynixSignups], ["Quality score", (r) => r.quality.score],
      ],
    },
  }, { range: { from: range.from, to: range.to }, previousRange: { from: previous.from, to: previous.to } });
}, { cacheSeconds: 30 });
