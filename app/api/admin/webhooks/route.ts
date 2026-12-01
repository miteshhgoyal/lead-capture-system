import { randomBytes } from "node:crypto";
import { dbConnect } from "@/lib/db";
import { adminOr401 } from "@/lib/admin-auth";
import { json, fail, readJson } from "@/lib/http";
import { LeadWebhook } from "@/lib/models/LeadWebhook";
import { Lead } from "@/lib/models/Lead";
import { Partner } from "@/lib/models/Partner";

export async function GET() {
  const a = await adminOr401();
  if (a instanceof Response) return a;
  await dbConnect();
  const now = Date.now();
  const d7 = new Date(now - 7 * 864e5), d30 = new Date(now - 30 * 864e5);
  const [hooks, stats, partners] = await Promise.all([
    LeadWebhook.find({}).sort({ createdAt: -1 }).lean(),
    Lead.aggregate([
      { $match: { webhookId: { $ne: null } } },
      {
        $group: {
          _id: "$webhookId",
          total: { $sum: 1 },
          last7: { $sum: { $cond: [{ $gte: ["$createdAt", d7] }, 1, 0] } },
          last30: { $sum: { $cond: [{ $gte: ["$createdAt", d30] }, 1, 0] } },
          joined: { $sum: { $cond: [{ $eq: ["$status", "joined"] }, 1, 0] } },
        },
      },
    ]),
    Partner.find({}).select("name slug").sort({ name: 1 }).lean(),
  ]);
  const byId = new Map(stats.map((s) => [String(s._id), s]));
  const pName = new Map(partners.map((p) => [String(p._id), p.name]));
  return json({
    ok: true,
    partners: partners.map((p) => ({ _id: String(p._id), name: p.name, slug: p.slug })),
    webhooks: hooks.map((h) => {
      const s = byId.get(String(h._id));
      return {
        _id: String(h._id),
        tag: h.tag,
        secret: h.secret,
        isActive: h.isActive,
        partnerId: h.partnerId ? String(h.partnerId) : null,
        partnerName: h.partnerId ? pName.get(String(h.partnerId)) ?? null : null,
        lastLeadAt: h.lastLeadAt ?? null,
        createdAt: h.createdAt,
        total: s?.total ?? 0,
        last7: s?.last7 ?? 0,
        last30: s?.last30 ?? 0,
        joined: s?.joined ?? 0,
      };
    }),
  });
}

export async function POST(req: Request) {
  const a = await adminOr401();
  if (a instanceof Response) return a;
  const b = ((await readJson(req)) ?? {}) as { tag?: string; partnerId?: string | null };
  const tag = String(b.tag ?? "").trim().slice(0, 100);
  if (!tag) return fail(400, "Name / tag is required");
  await dbConnect();
  const hook = await LeadWebhook.create({
    tag,
    partnerId: b.partnerId || null,
    secret: "whsec_" + randomBytes(24).toString("hex"),
  });
  return json({ ok: true, id: String(hook._id) });
}
