import { isValidObjectId } from "mongoose";
import { fail, json } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { Broadcast } from "@/lib/models/Broadcast";
import { DELIVERY_STATUSES, Delivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";

const PAGE_SIZE = 25;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Message log across every channel.
 * ?status=sent|failed|…|all  ?partnerId=  ?groupId=  ?broadcastId=  ?q= (text)  ?from=YYYY-MM-DD  ?to=YYYY-MM-DD  ?page=
 */
export async function GET(req: Request): Promise<Response> {
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;
  await dbConnect();

  const url = new URL(req.url);
  const sp = url.searchParams;
  const status = sp.get("status") ?? "all";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const q = (sp.get("q") ?? "").trim().slice(0, 100);

  const filter: Record<string, unknown> = {};
  if (status !== "all") {
    if (!(DELIVERY_STATUSES as readonly string[]).includes(status)) return fail(400, "Invalid status");
    filter.status = status;
  }
  for (const key of ["partnerId", "groupId", "broadcastId"] as const) {
    const v = sp.get(key);
    if (v) {
      if (!isValidObjectId(v)) return fail(400, `Invalid ${key}`);
      filter[key] = v;
    }
  }
  const range: Record<string, Date> = {};
  const from = sp.get("from");
  const to = sp.get("to");
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) range.$gte = new Date(`${from}T00:00:00`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) range.$lte = new Date(`${to}T23:59:59.999`);
  if (Object.keys(range).length) filter.createdAt = range;
  if (q) {
    const re = { $regex: escapeRe(q), $options: "i" };
    filter.$or = [{ preview: re }, { sourceText: re }];
  }

  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const [items, total, sent24h, failed24h, lastSent] = await Promise.all([
    Delivery.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Delivery.countDocuments(filter),
    Delivery.countDocuments({ status: "sent", sentAt: { $gte: dayAgo } }),
    Delivery.countDocuments({ status: "failed", updatedAt: { $gte: dayAgo } }),
    Delivery.findOne({ status: "sent" }).sort({ sentAt: -1 }).select("sentAt").lean(),
  ]);

  const [partners, groups, broadcasts] = await Promise.all([
    Partner.find({ _id: { $in: items.map((d) => d.partnerId) } }).select("name").lean(),
    TelegramGroup.find({ _id: { $in: items.map((d) => d.groupId) } }).select("title username chatType isPrimary").lean(),
    Broadcast.find({ _id: { $in: items.map((d) => d.broadcastId) } }).select("text createdBy media").lean(),
  ]);
  const pName = new Map(partners.map((p) => [String(p._id), p.name]));
  const gById = new Map(groups.map((g) => [String(g._id), g]));
  const bById = new Map(broadcasts.map((b) => [String(b._id), b]));

  return json({
    ok: true,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
    summary: { sent24h, failed24h, lastSentAt: lastSent?.sentAt?.toISOString() ?? null },
    deliveries: items.map((d) => {
      const g = gById.get(String(d.groupId));
      const b = bById.get(String(d.broadcastId));
      return {
        _id: String(d._id),
        broadcastId: String(d.broadcastId),
        original: b?.text ?? "",
        media: (b?.media ?? []).map((m) => m.kind),
        createdBy: b?.createdBy ?? "",
        partnerId: String(d.partnerId),
        partner: pName.get(String(d.partnerId)) ?? "(deleted partner)",
        groupId: String(d.groupId),
        group: g?.title || "(unknown channel)",
        username: g?.username ?? null,
        chatType: g?.chatType ?? "group",
        isPrimary: g?.isPrimary ?? false,
        status: d.status,
        autoApproved: d.autoApproved ?? false,
        style: d.style,
        sourceText: d.sourceText ?? null,
        preview: d.preview ?? null,
        error: d.error ?? null,
        failedStage: d.failedStage ?? null,
        createdAt: d.createdAt.toISOString(),
        sentAt: d.sentAt?.toISOString() ?? null,
        telegramMessageId: d.telegramMessageId ?? null,
      };
    }),
  });
}
