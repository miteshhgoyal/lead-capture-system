/**
 * Partner onboarding checklist, computed from live data on every request (nothing to keep in sync):
 *   1. contact   official email + phone (needed to open the Bynix account)
 *   2. telegram  the landing-page Telegram channel is connected to the bot
 *   3. bynix     Bynix account created (redirect to the admin's sign-up link, partner confirms)
 *   4. club      club account opened: details POSTed to the admin's API, done on `{ success: true }`
 *   5. leads     page link copied to share (or a first lead already came in)
 */
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import type { IPartner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { partnerLeadMatch } from "@/lib/partner-revenue";
import { channelUsername, parseTelegramLink } from "@/lib/telegram/links";
import { getSettings } from "@/lib/settings";
import { emailVerified, phoneVerified } from "@/lib/contact-verification";

export type StepState = "done" | "in_progress" | "todo";

export interface OnboardingData {
  steps: { contact: StepState; telegram: StepState; bynix: StepState; club: StepState; leads: StepState };
  doneCount: number;
  total: number;
  complete: boolean;
  contact: {
    email: string;
    phoneCountryCode: string;
    phoneNumber: string;
    /** Admin requires an otp.com code for this field. */
    verifyPhone: boolean;
    verifyEmail: boolean;
    phoneVerified: boolean;
    emailVerified: boolean;
  };
  telegram: {
    landingLink: string;
    /** public = we can check the connected channel is the right one; invite = private link, cannot check. */
    linkKind: "public" | "invite" | "unknown";
    expectedUsername: string | null;
    primary: { _id: string; title: string; username: string | null; linkMatched: boolean | null; connectedAt: string } | null;
    /** Primary channel connected but the landing page link now points somewhere else. */
    mismatch: boolean;
    extraChannels: number;
  };
  bynix: { status: string; requestedAt: string | null; openedAt: string | null; referral: string };
  club: {
    status: string;
    openedAt: string | null;
    accountId: string | null;
    error: string | null;
    configured: boolean;
    loginPhone: string;
    links: { android: string; ios: string; web: string };
  };
  leads: { total: number; shared: boolean };
}

export async function getOnboarding(partner: IPartner): Promise<OnboardingData> {
  await dbConnect();
  const [primary, extraChannels, leads, settings] = await Promise.all([
    TelegramGroup.findOne({ partnerId: partner._id, active: true, isPrimary: true }).lean(),
    TelegramGroup.countDocuments({ partnerId: partner._id, active: true, isPrimary: { $ne: true }, chatType: "channel" }),
    Lead.countDocuments(partnerLeadMatch(partner) as never),
    getSettings(),
  ]);

  const info = parseTelegramLink(partner.telegramLink);
  const expected = channelUsername(partner.telegramLink);
  const mismatch = !!(primary && expected && primary.username && primary.username !== expected);

  const verifyPhone = settings.partnerVerifyPhone === true;
  const verifyEmail = settings.partnerVerifyEmail === true;
  const pv = phoneVerified(partner);
  const ev = emailVerified(partner);
  const contactDone = !!(partner.email && partner.phoneCountryCode && partner.phoneNumber) && (!verifyPhone || pv) && (!verifyEmail || ev);
  const bynixStatus = partner.bynix?.status ?? "not_started";
  const clubStatus = partner.club?.status ?? "not_started";
  const steps = {
    contact: contactDone ? "done" : "todo",
    telegram: primary ? (mismatch ? "in_progress" : "done") : "todo",
    bynix: bynixStatus === "opened" ? "done" : bynixStatus === "redirected" ? "in_progress" : "todo",
    club: clubStatus === "opened" ? "done" : clubStatus === "pending" || clubStatus === "failed" ? "in_progress" : "todo",
    leads: leads > 0 || partner.linkSharedAt ? "done" : "todo",
  } satisfies OnboardingData["steps"];
  const doneCount = Object.values(steps).filter((s) => s === "done").length;

  return {
    steps,
    doneCount,
    total: 5,
    complete: doneCount === 5,
    contact: {
      email: partner.email ?? "",
      phoneCountryCode: partner.phoneCountryCode ?? "+91",
      phoneNumber: partner.phoneNumber ?? "",
      verifyPhone,
      verifyEmail,
      phoneVerified: pv,
      emailVerified: ev,
    },
    telegram: {
      landingLink: partner.telegramLink,
      linkKind: info.kind,
      expectedUsername: expected,
      primary: primary
        ? {
            _id: String(primary._id),
            title: primary.title || primary.chatId,
            username: primary.username ?? null,
            linkMatched: primary.linkMatched ?? null,
            connectedAt: primary.connectedAt.toISOString(),
          }
        : null,
      mismatch,
      extraChannels,
    },
    bynix: {
      status: bynixStatus,
      requestedAt: partner.bynix?.requestedAt?.toISOString() ?? null,
      openedAt: partner.bynix?.openedAt?.toISOString() ?? null,
      referral: partner.bynixReferralLink ?? "",
    },
    club: {
      status: clubStatus,
      openedAt: partner.club?.openedAt?.toISOString() ?? null,
      accountId: partner.club?.externalId ?? null,
      error: partner.club?.error ?? null,
      configured: !!settings.clubAccountApiUrl,
      loginPhone: partner.phoneCountryCode && partner.phoneNumber ? `${partner.phoneCountryCode} ${partner.phoneNumber}` : "",
      links: { android: settings.clubAppAndroidUrl ?? "", ios: settings.clubAppIosUrl ?? "", web: settings.clubAppWebUrl ?? "" },
    },
    leads: { total: leads, shared: !!partner.linkSharedAt },
  };
}
