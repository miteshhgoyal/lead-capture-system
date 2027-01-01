import { dbConnect } from "./db";
import { SiteSettings, type ISiteSettings } from "./models/SiteSettings";
import { DEFAULT_SETTINGS, type SiteSettingsData } from "./defaults";
import { cacheDel, cacheWrap } from "./redis";

const SETTINGS_CACHE_KEY = "settings:main";

export async function getSettings(): Promise<SiteSettingsData> {
  return cacheWrap(
    SETTINGS_CACHE_KEY,
    300,
    async () => {
      try {
        await dbConnect();
        const doc = await SiteSettings.findOne({ key: "main" }).lean<ISiteSettings | null>();
        if (!doc) {
          return DEFAULT_SETTINGS;
        }
        return {
          headline: doc.headline || DEFAULT_SETTINGS.headline,
          subheadline: doc.subheadline || DEFAULT_SETTINGS.subheadline,
          trustLine: doc.trustLine || DEFAULT_SETTINGS.trustLine,
          defaultTelegramLink: doc.defaultTelegramLink || DEFAULT_SETTINGS.defaultTelegramLink,
          defaultWhatsappLink: doc.defaultWhatsappLink || "",
          defaultZoomLink: doc.defaultZoomLink || "",
          defaultMentorName: doc.defaultMentorName || DEFAULT_SETTINGS.defaultMentorName,
          defaultMentorBio: doc.defaultMentorBio || DEFAULT_SETTINGS.defaultMentorBio,
          brandName: doc.brandName || DEFAULT_SETTINGS.brandName,
          brandTagline: doc.brandTagline || DEFAULT_SETTINGS.brandTagline,
          logoUrl: doc.logoUrl || DEFAULT_SETTINGS.logoUrl,
          primaryColor: doc.primaryColor || "",
          faqs: doc.faqs && doc.faqs.length > 0 ? doc.faqs : DEFAULT_SETTINGS.faqs,
          disclaimer: doc.disclaimer || DEFAULT_SETTINGS.disclaimer,
          contactEmail: doc.contactEmail || "",
          contactPhone: doc.contactPhone || "",
          contactAddress: doc.contactAddress || "",
          bynixSignupUrl: doc.bynixSignupUrl || "",
          telegramSenderNames: Array.isArray(doc.telegramSenderNames) ? doc.telegramSenderNames : [],
          clubAccountApiUrl: doc.clubAccountApiUrl || "",
          clubAccountApiSecret: doc.clubAccountApiSecret || "",
          clubAppAndroidUrl: doc.clubAppAndroidUrl || "",
          clubAppIosUrl: doc.clubAppIosUrl || "",
          clubAppWebUrl: doc.clubAppWebUrl || "",
          partnerVerifyPhone: doc.partnerVerifyPhone === true,
          partnerVerifyEmail: doc.partnerVerifyEmail === true,
          otpcomApiKey: doc.otpcomApiKey || "",
          otpcomBaseUrl: doc.otpcomBaseUrl || "",
          analytics: doc.analytics || DEFAULT_SETTINGS.analytics,
        };
      } catch (error) {
        console.error("[getSettings] DB read failed, falling back to defaults:", error);
        return DEFAULT_SETTINGS;
      }
    },
    { l1TtlMs: 10_000 }
  );
}

export async function updateSettings(data: Partial<SiteSettingsData>): Promise<SiteSettingsData> {
  await dbConnect();
  const updated = await SiteSettings.findOneAndUpdate(
    { key: "main" },
    { $set: data },
    { returnDocument: "after", upsert: true }
  ).lean<ISiteSettings>();

  await cacheDel(SETTINGS_CACHE_KEY, "root_page:main");

  return {
    headline: updated.headline,
    subheadline: updated.subheadline,
    trustLine: updated.trustLine,
    defaultTelegramLink: updated.defaultTelegramLink,
    defaultWhatsappLink: updated.defaultWhatsappLink || "",
    defaultZoomLink: updated.defaultZoomLink || "",
    defaultMentorName: updated.defaultMentorName,
    defaultMentorBio: updated.defaultMentorBio,
    brandName: updated.brandName,
    brandTagline: updated.brandTagline,
    logoUrl: updated.logoUrl,
    primaryColor: updated.primaryColor || "",
    faqs: updated.faqs,
    disclaimer: updated.disclaimer,
    contactEmail: updated.contactEmail || "",
    contactPhone: updated.contactPhone || "",
    contactAddress: updated.contactAddress || "",
    bynixSignupUrl: updated.bynixSignupUrl || "",
    telegramSenderNames: Array.isArray(updated.telegramSenderNames) ? updated.telegramSenderNames : [],
    clubAccountApiUrl: updated.clubAccountApiUrl || "",
    clubAccountApiSecret: updated.clubAccountApiSecret || "",
    clubAppAndroidUrl: updated.clubAppAndroidUrl || "",
    clubAppIosUrl: updated.clubAppIosUrl || "",
    clubAppWebUrl: updated.clubAppWebUrl || "",
    partnerVerifyPhone: updated.partnerVerifyPhone === true,
    partnerVerifyEmail: updated.partnerVerifyEmail === true,
    otpcomApiKey: updated.otpcomApiKey || "",
    otpcomBaseUrl: updated.otpcomBaseUrl || "",
    analytics: updated.analytics,
  };
}
