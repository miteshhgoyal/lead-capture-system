import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dbConnect } from "@/lib/db";
import { getPartnerSession } from "@/lib/partner-auth";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery } from "@/lib/models/Delivery";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { APPROVAL_WINDOW_MS, expireStale } from "@/lib/telegram/deliveries";
import { DEFAULT_STYLE } from "@/lib/telegram/styles";
import { channelUsername } from "@/lib/telegram/links";
import { PageHeader } from "@/components/admin/AdminPrimitives";
import { TelegramClient, type DeliveryView, type GroupView } from "./TelegramClient";

export const metadata: Metadata = { title: "Telegram" };
export const dynamic = "force-dynamic";

export default async function TelegramPage() {
  const partner = await getPartnerSession();
  if (!partner) redirect("/partner/login");
  await dbConnect();
  await expireStale();

  const [groups, deliveries] = await Promise.all([
    TelegramGroup.find({ partnerId: partner._id }).sort({ active: -1, isPrimary: -1, connectedAt: -1 }).lean(),
    Delivery.find({ partnerId: partner._id }).sort({ createdAt: -1 }).limit(60).lean(),
  ]);
  const broadcasts = await Broadcast.find({ _id: { $in: deliveries.map((d) => d.broadcastId) } }).select("text media").lean();
  const media = new Map(broadcasts.map((b) => [String(b._id), (b.media ?? []).map((m) => m.kind as string)]));
  const original = new Map(broadcasts.map((b) => [String(b._id), b.text]));
  const groupTitle = new Map(groups.map((g) => [String(g._id), g.title]));
  const groupActive = new Map(groups.map((g) => [String(g._id), g.active]));

  const expected = channelUsername(partner.telegramLink);
  const groupViews: GroupView[] = groups.map((g) => ({
    _id: String(g._id),
    title: g.title || g.chatId,
    username: g.username ?? null,
    chatType: g.chatType ?? "group",
    isPrimary: g.isPrimary ?? false,
    linkMatched: g.isPrimary ? (expected && g.username ? g.username === expected : (g.linkMatched ?? null)) : null,
    sentCount: g.sentCount ?? 0,
    lastSentAt: g.lastSentAt?.toISOString() ?? null,
    active: g.active,
    connectedAt: g.connectedAt.toISOString(),
    disconnectedAt: g.disconnectedAt?.toISOString() ?? null,
    disconnectReason: g.disconnectReason ?? null,
  }));

  const deliveryViews: DeliveryView[] = deliveries.map((d) => ({
    _id: String(d._id),
    group: groupTitle.get(String(d.groupId)) ?? "Unknown channel",
    groupActive: groupActive.get(String(d.groupId)) ?? false,
    original: original.get(String(d.broadcastId)) ?? "",
    media: media.get(String(d.broadcastId)) ?? [],
    preview: d.preview ?? null,
    unchanged: d.unchanged ?? false,
    autoApproved: d.autoApproved ?? false,
    version: d.version,
    status: d.status,
    style: d.style,
    error: d.error ?? null,
    createdAt: d.createdAt.toISOString(),
    expiresAt: d.pendingSince ? new Date(d.pendingSince.getTime() + APPROVAL_WINDOW_MS).toISOString() : null,
    sentAt: d.sentAt?.toISOString() ?? null,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telegram"
        highlight="Channels"
        description="Connect your Telegram channels. Company messages are rewritten in your style, use your name, and are posted there automatically."
      />
      <TelegramClient
        groups={groupViews}
        deliveries={deliveryViews}
        style={partner.style?.trim() || DEFAULT_STYLE}
        autoApprove={partner.telegramAutoApprove ?? false}
        landingLink={partner.telegramLink}
        expectedUsername={expected}
      />
    </div>
  );
}
