import { after } from "next/server";
import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { adminOr401 } from "@/lib/admin-auth";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery } from "@/lib/models/Delivery";
import { broadcastTargets, createBroadcast, generateBroadcast } from "@/lib/telegram/deliveries";

// The preview generation runs after the response (see after() below) and needs time for N rewrites.
export const maxDuration = 300;

const BodySchema = z.object({
  text: z.string().trim().min(1, "Write a message").max(4000, "Telegram messages are limited to 4096 characters"),
  autoSend: z.boolean().default(true),
  scope: z.enum(["all", "primary"]).default("all"),
});

const PAGE_SIZE = 20;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Broadcasts (search + paging) with per-status delivery counts, plus how many channels a new one would reach. */
export async function GET(req: Request): Promise<Response> {
  const admin = await adminOr401();
  if (admin instanceof Response) return admin;
  await dbConnect();

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const filter = q ? { text: { $regex: escapeRe(q), $options: "i" } } : {};

  const [broadcasts, total, all, primary] = await Promise.all([
    Broadcast.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Broadcast.countDocuments(filter),
    broadcastTargets("all"),
    broadcastTargets("primary"),
  ]);

  const counts = await Delivery.aggregate<{ _id: { b: unknown; s: string }; n: number; autoApproved: number; lastSent: Date | null }>([
    { $match: { broadcastId: { $in: broadcasts.map((b) => b._id) } } },
    {
      $group: {
        _id: { b: "$broadcastId", s: "$status" },
        n: { $sum: 1 },
        autoApproved: { $sum: { $cond: ["$autoApproved", 1, 0] } },
        lastSent: { $max: "$sentAt" },
      },
    },
  ]);
  const byBroadcast = new Map<string, { counts: Record<string, number>; autoApprovedCount: number; lastSentAt: Date | null }>();
  for (const c of counts) {
    const k = String(c._id.b);
    const row = byBroadcast.get(k) ?? { counts: {}, autoApprovedCount: 0, lastSentAt: null };
    row.counts[c._id.s] = c.n;
    row.autoApprovedCount += c.autoApproved;
    if (c.lastSent && (!row.lastSentAt || c.lastSent > row.lastSentAt)) row.lastSentAt = c.lastSent;
    byBroadcast.set(k, row);
  }

  return json({
    ok: true,
    targets: {
      groups: all.targets.length,
      partners: all.partners.size,
      primaryGroups: primary.targets.length,
      primaryPartners: primary.partners.size,
    },
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
    broadcasts: broadcasts.map((b) => ({
      _id: String(b._id),
      text: b.text,
      createdBy: b.createdBy,
      createdAt: b.createdAt.toISOString(),
      deliveryCount: b.deliveryCount,
      autoSend: b.autoSend ?? false,
      scope: b.scope ?? "all",
      counts: byBroadcast.get(String(b._id))?.counts ?? {},
      autoApprovedCount: byBroadcast.get(String(b._id))?.autoApprovedCount ?? 0,
      lastSentAt: byBroadcast.get(String(b._id))?.lastSentAt?.toISOString() ?? null,
    })),
  });
}

/** Creates a broadcast and one personalised Delivery per connected channel, then rewrites (and auto-sends) in the background. */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const admin = await adminOr401();
  if (admin instanceof Response) return admin;

  const parsed = BodySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid message");

  const r = await createBroadcast(parsed.data.text, admin.email, { autoSend: parsed.data.autoSend, scope: parsed.data.scope });
  if (r.deliveries > 0) {
    after(() => generateBroadcast(r.id).catch((e) => console.error("[telegram] preview generation failed:", e)));
  }
  return json({ ok: true, ...r, autoSend: parsed.data.autoSend });
}
