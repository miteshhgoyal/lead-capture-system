import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import { Partner } from "@/lib/models/Partner";
import { requireAdmin } from "@/lib/admin-auth";
import { addDays, APP_TZ, dayOf, zonedInstant } from "@/lib/app-time";
import { cacheWrap } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const asked = searchParams.get("range") ?? "";
    const range = ["7d", "30d", "90d", "all"].includes(asked) ? asked : "30d";

    const payload = await cacheWrap(
      `admin:stats:${range}`,
      15,
      async () => {
        await dbConnect();

        // Whole Indian days, like every other screen.
        const today = dayOf(new Date());
        const todayStart = zonedInstant(today);
        const sevenDaysAgo = zonedInstant(addDays(today, -6));
        const thirtyDaysAgo = zonedInstant(addDays(today, -29));

        const filterDate = range === "all" ? null : range === "7d" ? sevenDaysAgo : range === "90d" ? zonedInstant(addDays(today, -89)) : thirtyDaysAgo;
        // First in the pipeline, so the createdAt index is used and only the chosen period is read.
        const matchStage = filterDate ? [{ $match: { createdAt: { $gte: filterDate } } }] : [];
        const since = (d: Date) => Lead.countDocuments({ createdAt: { $gte: d } });

        const [[leadAgg], activePartnersCount, totalLeads, todayLeads, last7DaysLeads, last30DaysLeads] = await Promise.all([
          Lead.aggregate([
            ...matchStage,
            {
              $facet: {
                statusBreakdown: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
                partnerCounts: [
                  { $group: { _id: "$partnerSlug", name: { $first: "$partnerName" }, count: { $sum: 1 } } },
                  { $sort: { count: -1 } },
                  { $limit: 10 },
                ],
                capitalBreakdown: [{ $group: { _id: "$capital", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
                professionBreakdown: [{ $group: { _id: "$profession", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
                countryBreakdown: [{ $group: { _id: "$country", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }],
                stateBreakdown: [
                  { $match: { state: { $nin: [null, ""] } } },
                  { $group: { _id: "$state", count: { $sum: 1 } } },
                  { $sort: { count: -1 } },
                  { $limit: 10 },
                ],
                experienceBreakdown: [
                  { $match: { experience: { $nin: [null, ""] } } },
                  { $group: { _id: "$experience", count: { $sum: 1 } } },
                  { $sort: { count: -1 } },
                ],
                overTimeData: [
                  { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: APP_TZ } }, count: { $sum: 1 } } },
                  { $sort: { _id: 1 } },
                ],
              },
            },
          ]),
          Partner.countDocuments({ isActive: true }),
          Lead.countDocuments({}),
          since(todayStart),
          since(sevenDaysAgo),
          since(thirtyDaysAgo),
        ]);

        const inRange: number = (leadAgg?.statusBreakdown ?? []).reduce((n: number, x: { count: number }) => n + x.count, 0);

        return {
          ok: true,
          metrics: {
            totalLeads,
            todayLeads,
            last7DaysLeads,
            last30DaysLeads,
            activePartnersCount,
          },
          statusBreakdown: (leadAgg?.statusBreakdown ?? []).map((s: { _id?: string; count: number }) => ({ status: s._id || "new", count: s.count })),
          partnerBreakdown: (leadAgg?.partnerCounts ?? []).map((p: { _id: string; name?: string; count: number }) => ({
            slug: p._id,
            name: p.name || p._id,
            count: p.count,
            sharePct: inRange > 0 ? Math.round((p.count / inRange) * 100) : 0,
          })),
          capitalBreakdown: (leadAgg?.capitalBreakdown ?? []).map((c: { _id?: string; count: number }) => ({ capital: c._id || "Unknown", count: c.count })),
          professionBreakdown: (leadAgg?.professionBreakdown ?? []).map((p: { _id?: string; count: number }) => ({
            profession: p._id || "Unknown",
            count: p.count,
          })),
          countryBreakdown: (leadAgg?.countryBreakdown ?? []).map((c: { _id?: string; count: number }) => ({ country: c._id || "Unknown", count: c.count })),
          stateBreakdown: (leadAgg?.stateBreakdown ?? []).map((s: { _id: string; count: number }) => ({ state: s._id, count: s.count })),
          experienceBreakdown: (leadAgg?.experienceBreakdown ?? []).map((e: { _id: string; count: number }) => ({ experience: e._id, count: e.count })),
          overTime: (leadAgg?.overTimeData ?? []).map((d: { _id: string; count: number }) => ({ date: d._id, count: d.count })),
        };
      },
      { l1TtlMs: 5_000 }
    );

    return NextResponse.json(payload);
  } catch (error: any) {
    if (error?.status === 401) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    console.error("[api/admin/stats] Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to fetch stats" }, { status: 500 });
  }
}
