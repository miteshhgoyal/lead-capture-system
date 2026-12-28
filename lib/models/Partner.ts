import { LOGO_STYLES, type LogoStyle } from "@/lib/logo-style";
import { PAGE_STYLES, type PageStyle } from "@/lib/page-style";
import { COLOR_MODES, type ColorMode } from "@/lib/color-mode";
import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";
import type { HeroMedia } from "../page-builder/image-heroes";
import type {
  Archetype,
  ArtDirectionSpec,
  Brief,
  ComponentVariantMap,
  ContentConfig,
  LayoutConfig,
  PartnerSocialLinks,
  PartnerTestimonial,
  SectionHistoryMap,
  SectionKey,
  ThemeConfig,
} from "../page-builder/types";

export interface IPartnerTheme {
  /** The partner's single brand colour. Every other tone is derived from it. */
  primaryColor: string;
}

export const BYNIX_STATUSES = ["not_started", "redirected", "opened", "failed"] as const;
export type BynixStatus = (typeof BYNIX_STATUSES)[number];

/** Onboarding step "Open Bynix Club account". Redirect-only for now; later opened through the Bynix API. */
export interface IPartnerBynix {
  status: BynixStatus;
  /** "redirect" today; "api" once the account is opened server-side. */
  mode?: "redirect" | "api" | null;
  /** First / latest time the partner pressed the button. */
  requestedAt?: Date | null;
  lastRequestedAt?: Date | null;
  attempts?: number;
  /** Partner confirmed (or the API reported) the account exists. */
  openedAt?: Date | null;
  /** Whose Bynix link they were sent to ("admin" or a sub-admin id). */
  linkOwner?: string | null;
  /** Account / client id returned by the Bynix API (future). */
  externalId?: string | null;
  error?: string | null;
}

export const CLUB_STATUSES = ["not_started", "pending", "opened", "failed"] as const;
export type ClubStatus = (typeof CLUB_STATUSES)[number];

/** Onboarding step "Open club account": the partner's details are POSTed to the admin's account API. */
export interface IPartnerClub {
  status: ClubStatus;
  requestedAt?: Date | null;
  openedAt?: Date | null;
  attempts?: number;
  /** Account / client id from the API response (accountId, id or clientId), when it sends one. */
  externalId?: string | null;
  /** message / error from the last response. */
  message?: string | null;
  error?: string | null;
  /** HTTP status of the last call (0 = unreachable / timeout). */
  lastHttpStatus?: number | null;
}

export interface IPartner {
  _id: Types.ObjectId;
  /** External reference from IB Experts (lead id) for idempotent create-or-get. */
  externalRef?: string;
  name: string;
  slug: string;
  /** Official contact email (used for the Bynix account). */
  email?: string;
  /** Dial code with plus, e.g. "+91". */
  phoneCountryCode?: string;
  /** National number, digits only. */
  phoneNumber?: string;
  /** The partner's own Bynix referral link (stored for later use). */
  bynixReferralLink?: string;
  /** The exact phone (E.164) / email that was confirmed with an otp.com code, and when. */
  /** First time the partner copied their page link from onboarding (completes the last step). */
  linkSharedAt?: Date | null;
  phoneVerifiedValue?: string | null;
  phoneVerifiedAt?: Date | null;
  emailVerifiedValue?: string | null;
  emailVerifiedAt?: Date | null;
  bynix?: IPartnerBynix;
  club?: IPartnerClub;
  /** Telegram user who added the bot to the partner's landing-page channel. Used to match their next channels. */
  telegramUserId?: string;
  telegramUsername?: string;
  /** Landing page channel: the Telegram channel the partner must connect first. "" = not set yet (bulk import). */
  telegramLink: string;
  whatsappGroupLink?: string;
  zoomLink?: string;
  isActive: boolean;
  tagline?: string;
  mentorBio?: string;
  logoUrl?: string;
  /** "profile" shows the image in a circle. Missing = "logo". */
  logoStyle?: LogoStyle;
  /** "minimal" = hero with the lead form and a few cards. Missing = "full". */
  pageStyle?: PageStyle;
  /** Light / dark page. Missing = "auto". */
  colorMode?: ColorMode;
  faviconUrl?: string;
  theme: IPartnerTheme;
  testimonials?: PartnerTestimonial[];
  /** Generated once per partner (see lib/page-builder/generate.ts) and read on every render. */
  layoutConfig?: LayoutConfig | null;
  originalLayoutConfig?: LayoutConfig | null;
  sectionHistory?: SectionHistoryMap | null;
  lockedSections?: SectionKey[];
  introVideoUrl?: string;
  /** Images and placement for the image hero layouts (`hero_img*`). Kept when another hero is chosen. */
  heroMedia?: HeroMedia | null;
  socialLinks?: PartnerSocialLinks;
  contentConfig?: ContentConfig | null;
  themeConfig?: ThemeConfig | null;
  sectionOrder?: SectionKey[] | null;
  seed?: number | null;
  archetype?: Archetype | null;
  brief?: Partial<Brief> | null;
  templateId?: string | null;
  artDirection?: ArtDirectionSpec | null;
  variantConfig?: ComponentVariantMap | null;
  createdBy?: string;
  /** Admin / sub-admin account that created this partner (null for self-signups and legacy rows). */
  createdByAdminId?: Types.ObjectId | null;
  /** Partner portal login id (lowercase). Absent for partners that have no portal access yet. */
  /** Business share (0-100) of the revenue from this partner's leads. Admin-only: no partner-facing route writes it. */
  sharePercent?: number;
  loginId?: string;
  /** Tone the Telegram bot rewrites broadcasts in (a preset from lib/telegram/styles.ts or custom text, max 300 chars). */
  style?: string;
  /** Partner has opted to auto-post future Telegram previews after reviewing and enabling the option. */
  telegramAutoApprove?: boolean;
  /** scrypt hash (salt:key). Never selected by default: use `.select("+passwordHash")`. */
  passwordHash?: string;
  /** Set on accounts created with the default password: the portal stays closed until it is changed. */
  mustChangePassword?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const partnerThemeSchema = new Schema<IPartnerTheme>(
  {
    primaryColor: { type: String, default: "#3b36e0" },
  },
  { _id: false }
);

const bynixSchema = new Schema<IPartnerBynix>(
  {
    status: { type: String, enum: BYNIX_STATUSES, default: "not_started" },
    mode: { type: String, enum: ["redirect", "api", null], default: null },
    requestedAt: { type: Date, default: null },
    lastRequestedAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    openedAt: { type: Date, default: null },
    linkOwner: { type: String, default: null },
    externalId: { type: String, default: null },
    error: { type: String, default: null },
  },
  { _id: false }
);

const clubSchema = new Schema<IPartnerClub>(
  {
    status: { type: String, enum: CLUB_STATUSES, default: "not_started" },
    requestedAt: { type: Date, default: null },
    openedAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    externalId: { type: String, default: null },
    message: { type: String, default: null },
    error: { type: String, default: null },
    lastHttpStatus: { type: Number, default: null },
  },
  { _id: false }
);

const testimonialSchema = new Schema<PartnerTestimonial>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, trim: true },
    quote: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const partnerSchema = new Schema<IPartner>(
  {
    externalRef: { type: String, trim: true },
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    email: { type: String, trim: true, lowercase: true },
    phoneCountryCode: { type: String, trim: true },
    phoneNumber: { type: String, trim: true },
    bynixReferralLink: { type: String, trim: true },
    linkSharedAt: { type: Date, default: null },
    phoneVerifiedValue: { type: String, default: null },
    phoneVerifiedAt: { type: Date, default: null },
    emailVerifiedValue: { type: String, default: null },
    emailVerifiedAt: { type: Date, default: null },
    bynix: { type: bynixSchema, default: () => ({}) },
    club: { type: clubSchema, default: () => ({}) },
    telegramUserId: { type: String, trim: true },
    telegramUsername: { type: String, trim: true },
    telegramLink: { type: String, default: "", trim: true },
    whatsappGroupLink: { type: String, trim: true },
    zoomLink: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    tagline: { type: String, trim: true },
    mentorBio: { type: String, trim: true },
    logoUrl: { type: String, trim: true },
    logoStyle: { type: String, enum: LOGO_STYLES, default: "logo" },
    pageStyle: { type: String, enum: PAGE_STYLES, default: "full" },
    colorMode: { type: String, enum: COLOR_MODES, default: "auto" },
    faviconUrl: { type: String, trim: true },
    theme: { type: partnerThemeSchema, default: () => ({}) },
    testimonials: { type: [testimonialSchema], default: [] },
    layoutConfig: { type: Schema.Types.Mixed, default: null },
    originalLayoutConfig: { type: Schema.Types.Mixed, default: null },
    sectionHistory: { type: Schema.Types.Mixed, default: null },
    lockedSections: { type: [String], default: [] },
    introVideoUrl: { type: String, trim: true },
    heroMedia: { type: Schema.Types.Mixed, default: null },
    socialLinks: {
      type: {
        youtube: { type: String, trim: true },
        instagram: { type: String, trim: true },
        twitter: { type: String, trim: true },
        website: { type: String, trim: true },
      },
      default: undefined,
      _id: false,
    },
    contentConfig: { type: Schema.Types.Mixed, default: null },
    themeConfig: { type: Schema.Types.Mixed, default: null },
    sectionOrder: { type: Schema.Types.Mixed, default: null },
    seed: { type: Number, default: null },
    archetype: { type: String, trim: true, default: null },
    brief: { type: Schema.Types.Mixed, default: null },
    templateId: { type: String, trim: true, default: null },
    artDirection: { type: Schema.Types.Mixed, default: null },
    variantConfig: { type: Schema.Types.Mixed, default: null },
    createdBy: { type: String, trim: true },
    createdByAdminId: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null, index: true },
    sharePercent: { type: Number, default: 0, min: 0, max: 100 },
    loginId: { type: String, lowercase: true, trim: true },
    style: { type: String, trim: true, maxlength: 300, default: "Hinglish casual" },
    telegramAutoApprove: { type: Boolean, default: false },
    passwordHash: { type: String, select: false },
    mustChangePassword: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

partnerSchema.index({ slug: 1 }, { unique: true });
partnerSchema.index({ isActive: 1, createdAt: -1 });
partnerSchema.index({ telegramUserId: 1 }, { partialFilterExpression: { telegramUserId: { $type: "string" } } });
// Partial index (not sparse) so partners without a loginId never collide.
partnerSchema.index({ loginId: 1 }, { unique: true, partialFilterExpression: { loginId: { $type: "string" } } });
partnerSchema.index({ externalRef: 1 }, { unique: true, partialFilterExpression: { externalRef: { $type: "string" } } });

export const Partner: Model<IPartner> =
  defineModel<IPartner>("Partner", partnerSchema);
