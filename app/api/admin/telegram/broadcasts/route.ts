import { after } from "next/server";
import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery } from "@/lib/models/Delivery";
import { ownerIdFor } from "@/lib/admin-scope";
import { hit } from "@/lib/rate-limit";
import { checkMedia } from "@/lib/telegram/broadcast-media";
import { MAX_CAPTION, MAX_FILES } from "@/lib/telegram/media-rules";
import { broadcastTargets, brokerReach, createBroadcast, generateBroadcast } from "@/lib/telegram/deliveries";
import { hasBrokerPlaceholder } from "@/lib/telegram/promo";

// The preview generation runs after the response (see after() below) and needs time for N rewrites.
export const maxDuration = 300;

const BodySchema = z.object({
  text: z.string().trim().max(4000, "Telegram messages are limited to 4096 characters"),
  media: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).max(MAX_FILES).default([]),
  autoSend: z.boolean().default(true),
  scope: z.enum(["all", "primary"]).default("all"),
  promo: z.boolean().default(false),
})
  .refine((b) => b.text || b.media.length, "Write a message or attach a file")
  .refine((b) => !b.media.length || b.text.length <= MAX_CAPTION, `With files attached, the text can be up to ${MAX_CAPTION} characters`);

const PAGE_SIZE = 20;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Broadcasts (search + paging) with per-status delivery counts, plus how many channels a new one would reach. */
export async function GET(req: Request): Promise<Response> {
  const admin = await broadcasterOr401();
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
      media: (b.media ?? []).map((m) => m.kind),
      createdBy: b.createdBy,
      createdAt: b.createdAt.toISOString(),
      deliveryCount: b.deliveryCount,
      autoSend: b.autoSend ?? false,
      scope: b.scope ?? "all",
      promo: b.promo ?? false,
      counts: byBroadcast.get(String(b._id))?.counts ?? {},
      autoApprovedCount: byBroadcast.get(String(b._id))?.autoApprovedCount ?? 0,
      lastSentAt: byBroadcast.get(String(b._id))?.lastSentAt?.toISOString() ?? null,
    })),
  });
}

/** Creates a broadcast and one personalised Delivery per connected channel, then rewrites (and auto-sends) in the background. */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;

  const parsed = BodySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid message");

  if (!(await hit(`broadcast_${admin.id}`, 60, 3600)).ok) return fail(429, "Too many broadcasts in the last hour. Try again later.");
  await dbConnect();
  const media = await checkMedia(parsed.data.media, ownerIdFor(admin));
  if (typeof media === "string") return fail(400, media);

  const promo = parsed.data.promo || hasBrokerPlaceholder(parsed.data.text);
  if (promo) {
    const reach = await brokerReach(parsed.data.scope);
    if (reach.channels > 0 && reach.none === reach.channels) return fail(400, "No Bynix link is set yet. An admin can add it in Settings → Bynix Club sign-up link.");
  }

  const r = await createBroadcast(parsed.data.text, admin.email, { autoSend: parsed.data.autoSend, scope: parsed.data.scope, media, promo });
  if (r.deliveries > 0) {
    after(() => generateBroadcast(r.id).catch((e) => console.error("[telegram] preview generation failed:", e)));
  }
  return json({ ok: true, ...r, autoSend: parsed.data.autoSend });
}
