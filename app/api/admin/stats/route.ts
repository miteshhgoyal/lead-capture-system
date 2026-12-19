import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import { Partner } from "@/lib/models/Partner";
import { requireAdmin } from "@/lib/admin-auth";
import { cacheWrap } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "30d"; // 7d, 30d, 90d, all

    const payload = await cacheWrap(
      `admin:stats:${range}`,
      15,
      async () => {
        await dbConnect();

        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        let filterDate: Date | null = thirtyDaysAgo;
        if (range === "7d") filterDate = sevenDaysAgo;
        else if (range === "90d") filterDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        else if (range === "all") filterDate = null;

        const matchStage = filterDate ? [{ $match: { createdAt: { $gte: filterDate } } }] : [];

        const [[leadAgg], activePartnersCount] = await Promise.all([
          Lead.aggregate([
            {
              $facet: {
                totalLeads: [{ $count: "n" }],
                todayLeads: [{ $match: { createdAt: { $gte: todayStart } } }, { $count: "n" }],
                last7DaysLeads: [{ $match: { createdAt: { $gte: sevenDaysAgo } } }, { $count: "n" }],
                last30DaysLeads: [{ $match: { createdAt: { $gte: thirtyDaysAgo } } }, { $count: "n" }],
                statusBreakdown: [...matchStage, { $group: { _id: "$status", count: { $sum: 1 } } }],
                partnerCounts: [
                  ...matchStage,
                  { $group: { _id: "$partnerSlug", name: { $first: "$partnerName" }, count: { $sum: 1 } } },
                  { $sort: { count: -1 } },
                  { $limit: 10 },
                ],
                capitalBreakdown: [...matchStage, { $group: { _id: "$capital", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
                professionBreakdown: [...matchStage, { $group: { _id: "$profession", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
                countryBreakdown: [...matchStage, { $group: { _id: "$country", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }],
                stateBreakdown: [
                  ...matchStage,
                  { $match: { state: { $nin: [null, ""] } } },
                  { $group: { _id: "$state", count: { $sum: 1 } } },
                  { $sort: { count: -1 } },
                  { $limit: 10 },
                ],
                experienceBreakdown: [
                  ...matchStage,
                  { $match: { experience: { $nin: [null, ""] } } },
                  { $group: { _id: "$experience", count: { $sum: 1 } } },
                  { $sort: { count: -1 } },
                ],
                overTimeData: [
                  ...matchStage,
                  { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
                  { $sort: { _id: 1 } },
                ],
              },
            },
          ]),
          Partner.countDocuments({ isActive: true }),
        ]);

        const totalLeads: number = leadAgg?.totalLeads?.[0]?.n ?? 0;
        const todayLeads: number = leadAgg?.todayLeads?.[0]?.n ?? 0;
        const last7DaysLeads: number = leadAgg?.last7DaysLeads?.[0]?.n ?? 0;
        const last30DaysLeads: number = leadAgg?.last30DaysLeads?.[0]?.n ?? 0;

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
            sharePct: totalLeads > 0 ? Math.round((p.count / totalLeads) * 100) : 0,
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
