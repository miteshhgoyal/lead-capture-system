import { scoped } from "@/lib/admin-route";
import { ownerFilter } from "@/lib/admin-scope";
import { parseRange } from "@/lib/app-time";
import { json } from "@/lib/http";
import { dailySeries, periodTotals, reachable, readFilters, selectScope } from "@/lib/insights";
import { TelegramMessage } from "@/lib/models/Messaging";

export const GET = scoped(async ({ sp, scope }) => {
  const f = readFilters(sp);
  const { preset, range, previous } = parseRange(sp);
  const sel = await selectScope(scope, f);
  const [now, before, series, subscribers, upcoming] = await Promise.all([
    periodTotals(scope, sel, f, range),
    periodTotals(scope, sel, f, previous),
    dailySeries(scope, sel, f, range),
    reachable(scope, sel, f),
    TelegramMessage.find({ ...ownerFilter(scope), status: "scheduled" }).sort({ scheduledAt: 1 }).limit(5).select("text media scheduledAt counts createdBy").lean(),
  ]);
  return json({
    ok: true,
    preset, range: { from: range.from, to: range.to }, previousRange: { from: previous.from, to: previous.to },
    totals: { subadmins: scope.team.filter((m) => m.id !== scope.selfId).length, partners: sel.partners.length, activePartners: sel.partners.filter((p) => p.isActive !== false).length, channels: sel.channels.length, subscribers },
    now, before, series,
    upcoming: upcoming.map((m) => ({ id: String(m._id), text: m.text.slice(0, 160) || "(photo or video)", scheduledAt: m.scheduledAt.toISOString(), total: m.counts.total, createdBy: m.createdBy })),
  });
}, { cacheSeconds: 30 });
