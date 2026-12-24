/** Tracking links (/go/<code>), clicks and Bynix sign-ups. */
import { createHmac, randomBytes } from "node:crypto";
import type { Types } from "mongoose";
import { bynixLinkFor } from "./bynix-links";
import { dbConnect } from "./db";
import { BynixSignup, LinkClick, TrackingLink, type ITrackingLink, type TrackingKind } from "./models/Tracking";
import { Partner } from "./models/Partner";
import { hit } from "./rate-limit";
import { botUsernameFor } from "./telegram/bots";

export const siteUrl = (): string => (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
export const goUrl = (code: string): string => `${siteUrl()}/go/${code}`;
/** Query parameter a landing page visit carries, so a registration can be traced to its link. */
export const SRC_PARAM = "src";
export const isCode = (s: unknown): s is string => typeof s === "string" && /^[a-z0-9]{8,16}$/.test(s);

const newCode = () => Array.from(randomBytes(10), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|headless|monitor/i;
export const isCrawler = (ua: string | null): boolean => !ua || BOT_UA.test(ua);

export function visitorHash(ip: string, ua: string, day: string): string {
  return createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "dev").update(`${ip}|${ua}|${day}`).digest("hex").slice(0, 24);
}

export interface LinkInput {
  kind: TrackingKind;
  partnerId?: Types.ObjectId | string | null;
  channelId?: Types.ObjectId | string | null;
  ownerAdminId?: Types.ObjectId | string | null;
  botKey?: string | null;
  label?: string;
  createdBy?: string;
}
/** The link for this partner / channel / kind; made on first use. */
export async function ensureLink(input: LinkInput): Promise<ITrackingLink> {
  await dbConnect();
  const where = {
    partnerId: input.partnerId ?? null,
    channelId: input.channelId ?? null,
    kind: input.kind,
    botKey: input.botKey ?? null,
    // The owner only tells links apart when there is no partner.
    ownerAdminId: input.partnerId ? null : (input.ownerAdminId ?? null),
  } as Record<string, unknown>;
  for (let i = 0; ; i++) {
    try {
      const doc = await TrackingLink.findOneAndUpdate(
        where,
        { $setOnInsert: { code: newCode(), label: input.label ?? "", createdBy: input.createdBy ?? "", active: true } },
        { upsert: true, returnDocument: "after" }
      ).lean();
      return doc as ITrackingLink;
    } catch (e) {
      if ((e as { code?: number }).code !== 11000 || i >= 3) throw e;
    }
  }
}

/** Where a tracking link leads right now, recording the click unless a crawler opened it. */
export async function followLink(code: string, who: { ip: string; ua: string | null; day: string }): Promise<string | null> {
  await dbConnect();
  const link = await TrackingLink.findOne({ code, active: true }).lean();
  if (!link) return null;
  const partner = link.partnerId ? await Partner.findById(link.partnerId).select("slug isActive createdByAdminId").lean() : null;
  if (link.partnerId && !partner?.isActive) return null;

  let target: string | null = null;
  let linkOwner: string | null = null;
  if (link.kind === "bynix") {
    const r = await bynixLinkFor(partner ? partner.createdByAdminId : link.ownerAdminId);
    target = r?.url ?? null;
    linkOwner = r?.owner ?? null;
  } else if (link.kind === "page" && partner) target = `${siteUrl()}/${partner.slug}?${SRC_PARAM}=${code}`;
  else if (link.kind === "invite") target = link.inviteUrl ?? null;
  else if (link.kind === "bot") {
    const username = await botUsernameFor(link.botKey ?? "platform");
    target = username ? `https://t.me/${username}?start=${code}` : null;
  }
  if (!target) return partner ? `${siteUrl()}/${partner.slug}` : null;

  // A script hammering a link is still redirected, but only counted up to the limit.
  if (!isCrawler(who.ua) && (await hit(`go_${code}_${who.ip}`, 20, 3600)).ok) {
    await LinkClick.create({
      linkId: link._id,
      kind: link.kind,
      partnerId: link.partnerId ?? null,
      channelId: link.channelId ?? null,
      ownerAdminId: partner ? (partner.createdByAdminId ?? null) : (link.ownerAdminId ?? null),
      linkOwner,
      visitor: visitorHash(who.ip, who.ua ?? "", who.day),
    });
  }
  return target;
}

/** A registration came in: which tracking link brought the visitor (from the page address), if it is this partner's. */
export async function sourceOfLead(landingUrl: string | undefined, partnerId: unknown): Promise<{ linkId: Types.ObjectId; channelId: Types.ObjectId | null } | null> {
  if (!landingUrl || !partnerId) return null;
  let code: string | null = null;
  try {
    code = new URL(landingUrl).searchParams.get(SRC_PARAM);
  } catch {
    return null;
  }
  if (!isCode(code)) return null;
  const link = await TrackingLink.findOne({ code, partnerId: String(partnerId) }).select("_id channelId").lean();
  return link ? { linkId: link._id, channelId: link.channelId ?? null } : null;
}

/** Counts a Bynix account once. */
export async function recordBynixSignup(s: { key: string; linkOwner: string; partnerId?: unknown }): Promise<boolean> {
  await dbConnect();
  const { key, ...rest } = s;
  const r = await BynixSignup.updateOne({ key }, { $setOnInsert: { ...rest, at: new Date() } } as never, { upsert: true });
  return r.upsertedCount > 0;
}

/** Channel behind an invite link Telegram reported on a join. */
export async function linkByInvite(inviteUrl: string | undefined): Promise<Types.ObjectId | null> {
  if (!inviteUrl) return null;
  return (await TrackingLink.findOne({ inviteUrl }).select("_id").lean())?._id ?? null;
}
