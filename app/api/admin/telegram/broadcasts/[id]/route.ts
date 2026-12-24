import { isValidObjectId } from "mongoose";
import { fail, json } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";

/** One broadcast with every delivery (partner, channel, status, personalised source, final text). */
export async function GET(_req: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;
  const { id } = await props.params;
  if (!isValidObjectId(id)) return fail(404, "not_found");

  await dbConnect();
  const b = await Broadcast.findById(id).lean();
  if (!b) return fail(404, "not_found");
  const deliveries = await Delivery.find({ broadcastId: b._id }).sort({ _id: 1 }).lean();
  const [partners, groups] = await Promise.all([
    Partner.find({ _id: { $in: deliveries.map((d) => d.partnerId) } }).select("name").lean(),
    TelegramGroup.find({ _id: { $in: deliveries.map((d) => d.groupId) } }).select("title username chatType isPrimary").lean(),
  ]);
  const pName = new Map(partners.map((p) => [String(p._id), p.name]));
  const gById = new Map(groups.map((g) => [String(g._id), g]));

  return json({
    ok: true,
    broadcast: {
      _id: String(b._id),
      text: b.text,
      media: (b.media ?? []).map((m) => m.kind),
      createdBy: b.createdBy,
      createdAt: b.createdAt.toISOString(),
      autoSend: b.autoSend ?? false,
      scope: b.scope ?? "all",
    },
    deliveries: deliveries.map((d) => {
      const g = gById.get(String(d.groupId));
      return {
        _id: String(d._id),
        partner: pName.get(String(d.partnerId)) ?? "(deleted partner)",
        group: g?.title || "(unknown channel)",
        username: g?.username ?? null,
        chatType: g?.chatType ?? "group",
        isPrimary: g?.isPrimary ?? false,
        style: d.style,
        status: d.status,
        autoApproved: d.autoApproved ?? false,
        sourceText: d.sourceText ?? null,
        preview: d.preview ?? null,
        error: d.error ?? null,
        failedStage: d.failedStage ?? null,
        sentAt: d.sentAt?.toISOString() ?? null,
        telegramMessageId: d.telegramMessageId ?? null,
      };
    }),
  });
}
