import { LOGO_STYLES } from "@/lib/logo-style";
import { PAGE_STYLES } from "@/lib/page-style";
import { COLOR_MODES } from "@/lib/color-mode";
import { z } from "zod";
import { ARCHETYPES } from "../page-builder/types";
import { HexColorRegex, PartnerSchema, BriefSchema } from "./partner";
import { dialCodeSchema, emailSchema, phoneNumberSchema } from "./contact";
import { IntroVideoUrlSchema, SocialLinksSchema, TestimonialsSchema } from "../page-builder/section-ops";

/** Partner-supplied links end up as href on a public page: allow only http(s), never javascript: etc. */
const httpUrl = (msg: string) =>
  z
    .string()
    .trim()
    .url(msg)
    .refine((u) => /^https?:\/\//i.test(u), "Link must start with http:// or https://");

const optionalHttpUrl = (msg: string) => httpUrl(msg).or(z.literal("")).optional();

/** Logo must be one of our uploads (/uploads/...) or an https image URL (Cloudinary). */
const logoUrl = z
  .string()
  .trim()
  .max(500)
  .refine((u) => u === "" || /^\/uploads\/[\w.-]+$/.test(u) || /^https:\/\//i.test(u), "Invalid logo URL")
  .optional();

export const loginIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Login ID must be at least 3 characters")
  .max(200, "Login ID is too long")
  .regex(/^[a-z0-9._@+-]+$/, "Login ID can use letters, numbers and . _ @ + - only");

/** A Bynix referral code (letters, digits, - _) or an https link that carries it. */
export const bynixReferral = z
  .string()
  .trim()
  .max(500, "That is too long")
  .refine(
    (v) => v === "" || (/^https?:\/\//i.test(v) ? z.string().url().safeParse(v).success : /^[A-Za-z0-9_-]{2,64}$/.test(v)),
    "Paste your Bynix referral code (letters and numbers) or your referral link (https://…)"
  );

export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(100, "Password is too long");

const profileFields = {
  telegramLink: httpUrl("Please enter a valid Telegram link (e.g. https://t.me/...)"),
  whatsappGroupLink: optionalHttpUrl("Please enter a valid WhatsApp link"),
  tagline: z.string().trim().max(200).optional(),
  mentorBio: z.string().trim().max(1000).optional(),
  logoUrl,
  logoStyle: z.enum(LOGO_STYLES).optional(),
  primaryColor: z.string().regex(HexColorRegex, "Invalid hex color"),
};

/** Public self sign-up. */
export const PartnerSignupSchema = z.object({
  name: PartnerSchema.shape.name,
  slug: PartnerSchema.shape.slug,
  loginId: loginIdSchema.optional(),
  password: passwordSchema,
  email: emailSchema,
  phoneCountryCode: dialCodeSchema,
  phoneNumber: phoneNumberSchema,
  ...profileFields,
  primaryColor: profileFields.primaryColor.default("#3b36e0"),
  pageStyle: z.enum(PAGE_STYLES).optional(),
  colorMode: z.enum(COLOR_MODES).optional(),
  /** The channel made with "Create my channel instantly". */
  channelToken: z.string().uuid().optional(),
  archetype: z.enum(ARCHETYPES).optional(),
  brief: BriefSchema.optional(),
  hp_company: z.string().optional(), // honeypot
});

/** A partner editing their own page. Slug / isActive are deliberately not editable here. */
export const PartnerSelfUpdateSchema = z
  .object({
    name: PartnerSchema.shape.name,
    ...profileFields,
    style: z.string().trim().min(1, "Pick a style").max(300, "Style can be at most 300 characters"),
    telegramAutoApprove: z.boolean(),
    email: emailSchema,
    phoneCountryCode: dialCodeSchema,
    phoneNumber: phoneNumberSchema,
    /** Partner's own Bynix referral code or link. Stored now, used later. */
    bynixReferralLink: bynixReferral,
    testimonials: TestimonialsSchema,
    introVideoUrl: IntroVideoUrlSchema,
    socialLinks: SocialLinksSchema,
    currentPassword: z.string().max(100).optional(),
    newPassword: passwordSchema.optional(),
  })
  .partial();

/** Admin sets / resets portal access. */
export const AdminCredentialsSchema = z.object({
  loginId: loginIdSchema,
  password: passwordSchema.optional(),
});
