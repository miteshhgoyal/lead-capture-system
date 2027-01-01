import { LOGO_STYLES } from "@/lib/logo-style";
import { PAGE_STYLES } from "@/lib/page-style";
import { COLOR_MODES } from "@/lib/color-mode";
import { z } from "zod";
import { dialCodeSchema, emailSchema, phoneNumberSchema } from "./contact";
import { ARCHETYPES, CTA_MODES, TONES } from "../page-builder/types";
import { IntroVideoUrlSchema, SocialLinksSchema, TestimonialsSchema } from "../page-builder/section-ops";

export const BriefSchema = z.object({
  archetype: z.enum(ARCHETYPES).default("webinar"),
  brandName: z.string().trim().max(120).optional(),
  tagline: z.string().trim().max(200).optional(),
  offer: z.string().trim().max(400).optional(),
  audience: z.string().trim().max(200).optional(),
  primaryCta: z.string().trim().max(80).optional(),
  ctaMode: z.enum(CTA_MODES).default("form"),
  proof: z.array(z.string().trim().max(160)).max(6).optional(),
  keywords: z.array(z.string().trim().max(60)).max(10).optional(),
  tone: z.enum(TONES).optional(),
});

export const RESERVED_SLUGS = new Set([
  "admin",
  "go",
  "api",
  "login",
  "logout",
  "dashboard",
  "_next",
  "static",
  "assets",
  "favicon",
  "favicon.png",
  "robots",
  "robots.txt",
  "sitemap",
  "sitemap.xml",
  "thank-you",
  "uploads",
  "public",
  "settings",
  "direct",
  "lead",
  "leads",
  "partner",
  "partners",
  "privacy",
  "terms",
  "about",
  "contact",
  "dev",
  "autodm",
  "bot",
  "data-deletion",
  "join",
  "cookies",
  "disclaimer",
  "partner-rules",
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.toLowerCase().trim());
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w-]+/g, "") // Remove all non-word chars
    .replace(/--+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start of text
    .replace(/-+$/, ""); // Trim - from end of text
}

export const HexColorRegex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const PartnerSchema = z.object({
  name: z.string().trim().min(2, "Partner name is required").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(50, "Slug is too long")
    .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
    .refine((s) => !isReservedSlug(s), {
      message: "This slug is reserved and cannot be used",
    }),
  email: emailSchema,
  phoneCountryCode: dialCodeSchema,
  phoneNumber: phoneNumberSchema,
  telegramLink: z
    .string()
    .trim()
    .url("Please enter a valid Telegram link (e.g. https://t.me/...)"),
  whatsappGroupLink: z
    .string()
    .trim()
    .url("Please enter a valid WhatsApp link")
    .or(z.literal(""))
    .optional(),
  zoomLink: z
    .string()
    .trim()
    .url("Please enter a valid Zoom link")
    .or(z.literal(""))
    .optional(),
  isActive: z.boolean().default(true),
  sharePercent: z.number().min(0, "Share must be 0-100").max(100, "Share must be 0-100").optional(),
  testimonials: TestimonialsSchema.optional(),
  introVideoUrl: IntroVideoUrlSchema.optional(),
  socialLinks: SocialLinksSchema.optional(),
  tagline: z.string().trim().max(200).optional(),
  mentorBio: z.string().trim().max(1000).optional(),
  archetype: z.enum(ARCHETYPES).optional(),
  brief: BriefSchema.optional(),
  logoUrl: z.string().trim().optional(),
  logoStyle: z.enum(LOGO_STYLES).optional(),
  pageStyle: z.enum(PAGE_STYLES).optional(),
  colorMode: z.enum(COLOR_MODES).optional(),
  faviconUrl: z.string().trim().optional(),
  theme: z
    .object({
      primaryColor: z.string().regex(HexColorRegex, "Invalid hex color").default("#3b36e0"),
    })
    .default({ primaryColor: "#3b36e0" }),
});

export type PartnerFormData = z.infer<typeof PartnerSchema>;
