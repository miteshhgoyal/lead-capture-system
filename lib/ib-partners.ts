import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isValidObjectId, Types } from "mongoose";
import { z } from "zod";
import { hashPasswordAsync } from "./admin-auth";
import { loadTeam, type TeamMember } from "./admin-scope";
import { invalidateAdminTree } from "./admin-tree";
import { dbConnect } from "./db";
import { IPartner, Partner } from "./models/Partner";
import { generatePartnerPage } from "./page-builder/generate";
import { allocateSlug } from "./partner-bulk";
import { invalidatePartnerCache } from "./partner-auth";
import { parseTelegramLink } from "./telegram/links";
import { checkMobile, dialCodeSchema, emailSchema, phoneNumberSchema } from "./validation/contact";
import { HexColorRegex, isReservedSlug, slugify } from "./validation/partner";

const optionalUrl = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.string().trim().url().max(300).optional()
);

export const IbCreatePartnerSchema = z.object({
  externalRef: z.string().trim().min(1, "externalRef is required").max(120),
  name: z.string().trim().min(2, "Partner name is required").max(100),
  slug: z.string().trim().toLowerCase().min(2).max(50).optional(),
  email: emailSchema,
  phoneCountryCode: dialCodeSchema.default("+91"),
  phoneNumber: phoneNumberSchema,
  telegramLink: z.string().trim().url("Enter a valid Telegram channel or invite link").max(300),
  telegramUsername: z.string().trim().max(64).optional(),
  instagram: optionalUrl,
  youtube: optionalUrl,
  website: optionalUrl,
  tagline: z.string().trim().max(200).optional(),
  themeColor: z.string().regex(HexColorRegex, "Invalid hex color").default("#3b36e0"),
  createPortalLogin: z.boolean().default(true),
  /** Sub-admin picked in IB Experts. Wins over `ownerEmails`. */
  subadminId: z.string().trim().min(1).max(64).nullish(),
  /** Lead owner first, then their managers: the first active sub-admin with one of these emails gets the partner. */
  ownerEmails: z.array(z.string().trim().toLowerCase().max(200)).max(10).default([]),
});

export const IbUpdatePartnerSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  slug: z.string().trim().toLowerCase().min(2).max(50).regex(/^[a-z0-9-]+$/).optional(),
  telegramLink: z.string().trim().url("Enter a valid Telegram channel or invite link").max(300).optional(),
  instagram: optionalUrl,
  youtube: optionalUrl,
  website: optionalUrl,
  isActive: z.boolean().optional(),
  /** Moves the partner to this sub-admin; null = directly under the admin. */
  subadminId: z.string().trim().min(1).max(64).nullable().optional(),
});

export type IbSubadminDto = { id: string; name: string; email: string };

export type IbPartnerDto = {
  id: string;
  externalRef: string | null;
  name: string;
  slug: string;
  url: string;
  loginId: string | null;
  telegramLink: string;
  isActive: boolean;
  /** Sub-admin who owns the partner; null = directly under the admin. */
  subadmin: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
};

export async function listIbSubadmins(): Promise<IbSubadminDto[]> {
  return (await loadTeam()).filter((m) => m.isActive).map(({ id, name, email }) => ({ id, name, email }));
}

export function publicPartnerUrl(slug: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://freecourselink.com").replace(/\/+$/, "");
  return `${base}/${slug}`;
}

export function toIbPartnerDto(p: Pick<IPartner, "_id" | "externalRef" | "name" | "slug" | "loginId" | "telegramLink" | "isActive" | "createdByAdminId" | "createdAt" | "updatedAt">, team: TeamMember[]): IbPartnerDto {
  const owner = team.find((m) => m.id === String(p.createdByAdminId ?? ""));
  return {
    id: String(p._id),
    externalRef: p.externalRef ?? null,
    name: p.name,
    slug: p.slug,
    url: publicPartnerUrl(p.slug),
    loginId: p.loginId ?? null,
    telegramLink: p.telegramLink,
    isActive: p.isActive !== false,
    subadmin: owner ? { id: owner.id, name: owner.name } : null,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : String(p.updatedAt),
  };
}

function generateStrongPassword(): string {
  return randomBytes(12).toString("base64url");
}

function validateTelegramChannelUrl(link: string): string | null {
  const parsed = parseTelegramLink(link);
  if (parsed.kind === "unknown") {
    return "Enter a valid Telegram channel link (https://t.me/<channel> or https://t.me/+invite)";
  }
  return null;
}

export async function checkSlugAvailability(input: { slug?: string; name?: string; email?: string }): Promise<{
  available: boolean;
  slug: string;
  suggestedSlug: string;
  reason?: string;
}> {
  await dbConnect();
  const existingSlugs = await Partner.find({}).select("slug").lean<{ slug: string }[]>();
  const taken = new Set(existingSlugs.map((s) => s.slug.toLowerCase()));

  const requested = input.slug ? slugify(input.slug) : "";
  if (requested) {
    if (requested.length < 2 || !/^[a-z0-9-]+$/.test(requested)) {
      const suggested = allocateSlug(input.name || requested, input.email || "", new Set(taken));
      return { available: false, slug: requested, suggestedSlug: suggested, reason: "Invalid slug format" };
    }
    if (isReservedSlug(requested)) {
      const suggested = allocateSlug(input.name || requested, input.email || "", new Set(taken));
      return { available: false, slug: requested, suggestedSlug: suggested, reason: "Slug is reserved" };
    }
    if (taken.has(requested)) {
      const suggested = allocateSlug(requested, input.email || "", new Set(taken));
      return { available: false, slug: requested, suggestedSlug: suggested, reason: "Slug is already taken" };
    }
    return { available: true, slug: requested, suggestedSlug: requested };
  }

  const suggested = allocateSlug(input.name || "partner", input.email || "", taken);
  return { available: true, slug: suggested, suggestedSlug: suggested };
}

async function allocateUniqueLoginId(email: string, slug: string): Promise<string> {
  const candidates = [email.toLowerCase().trim(), `${slug}@partner.local`, `${slug}-${randomBytes(2).toString("hex")}@partner.local`];
  for (const candidate of candidates) {
    if (!(await Partner.exists({ loginId: candidate }))) return candidate;
  }
  return `${slug}-${randomBytes(4).toString("hex")}@partner.local`;
}

export async function createOrGetIbPartner(raw: unknown): Promise<
  | {
      ok: true;
      status: number;
      created: boolean;
      partner: IbPartnerDto;
      credentials: { loginId: string; password: string } | null;
    }
  | { ok: false; status: number; error: string }
> {
  const parsed = IbCreatePartnerSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, status: 400, error: parsed.error.issues[0]?.message ?? "Invalid payload" };
  }
  const d = parsed.data;
  const mobile = checkMobile(d.phoneCountryCode, d.phoneNumber);
  if (!mobile.ok) return { ok: false, status: 400, error: mobile.error };
  const tgErr = validateTelegramChannelUrl(d.telegramLink);
  if (tgErr) return { ok: false, status: 400, error: tgErr };

  await dbConnect();

  // Idempotent replay by externalRef (never return plaintext password on existing records).
  const existing = await Partner.findOne({ externalRef: d.externalRef }).lean<IPartner | null>();
  const team = await loadTeam();
  if (existing) {
    return {
      ok: true,
      status: 200,
      created: false,
      partner: toIbPartnerDto(existing, team),
      credentials: null,
    };
  }

  const active = team.filter((m) => m.isActive);
  const subadmin = d.subadminId
    ? active.find((m) => m.id === d.subadminId)
    : d.ownerEmails.map((email) => active.find((m) => m.email.toLowerCase() === email)).find(Boolean);
  if (d.subadminId && !subadmin) return { ok: false, status: 400, error: "The chosen sub-admin does not exist or is inactive" };

  const slugCheck = await checkSlugAvailability({ slug: d.slug, name: d.name, email: d.email });
  const chosenSlug = d.slug ? (slugCheck.available ? slugCheck.slug : slugCheck.suggestedSlug) : slugCheck.suggestedSlug;

  let loginId: string | undefined;
  let plainPassword: string | undefined;
  let passwordHash: string | undefined;
  if (d.createPortalLogin) {
    loginId = await allocateUniqueLoginId(d.email, chosenSlug);
    plainPassword = generateStrongPassword();
    passwordHash = await hashPasswordAsync(plainPassword);
  }

  const socialLinks =
    d.instagram || d.youtube || d.website
      ? {
          ...(d.instagram ? { instagram: d.instagram } : {}),
          ...(d.youtube ? { youtube: d.youtube } : {}),
          ...(d.website ? { website: d.website } : {}),
        }
      : undefined;

  try {
    const partner = await Partner.create({
      externalRef: d.externalRef,
      name: d.name,
      slug: chosenSlug,
      email: d.email,
      phoneCountryCode: d.phoneCountryCode,
      phoneNumber: mobile.number,
      telegramLink: d.telegramLink,
      telegramUsername: d.telegramUsername?.replace(/^@/, "").toLowerCase() || undefined,
      tagline: d.tagline,
      socialLinks,
      theme: { primaryColor: d.themeColor },
      isActive: true,
      loginId,
      passwordHash,
      createdBy: "ib-experts",
      createdByAdminId: subadmin ? new Types.ObjectId(subadmin.id) : null,
      ...generatePartnerPage(
        { theme: { primaryColor: d.themeColor }, name: d.name, tagline: d.tagline },
        { pro: true, archetype: "webinar" }
      ),
    });

    void invalidateAdminTree().catch(() => {});
    try {
      revalidatePath(`/${chosenSlug}`);
      revalidatePath("/");
    } catch {
      /* ignore revalidation outside Next runtime (tests) */
    }

    return {
      ok: true,
      status: 201,
      created: true,
      partner: toIbPartnerDto(partner, team),
      credentials: loginId && plainPassword ? { loginId, password: plainPassword } : null,
    };
  } catch (err) {
    const code = (err as { code?: number }).code;
    if (code === 11000) {
      const replay = await Partner.findOne({ externalRef: d.externalRef }).lean<IPartner | null>();
      if (replay) {
        return {
          ok: true,
          status: 200,
          created: false,
          partner: toIbPartnerDto(replay, team),
          credentials: null,
        };
      }
      return { ok: false, status: 409, error: "Partner slug or login already exists" };
    }
    throw err;
  }
}

async function findByIdOrExternalRef(idOrRef: string) {
  await dbConnect();
  if (isValidObjectId(idOrRef)) {
    const byId = await Partner.findById(idOrRef);
    if (byId) return byId;
  }
  return Partner.findOne({ externalRef: idOrRef });
}

export async function getIbPartner(idOrRef: string): Promise<IbPartnerDto | null> {
  const doc = await findByIdOrExternalRef(idOrRef);
  return doc ? toIbPartnerDto(doc, await loadTeam()) : null;
}

export async function updateIbPartner(
  idOrRef: string,
  raw: unknown
): Promise<{ ok: true; partner: IbPartnerDto } | { ok: false; status: number; error: string }> {
  const parsed = IbUpdatePartnerSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, status: 400, error: parsed.error.issues[0]?.message ?? "Invalid payload" };
  }
  const d = parsed.data;
  if (d.telegramLink !== undefined) {
    const tgErr = validateTelegramChannelUrl(d.telegramLink);
    if (tgErr) return { ok: false, status: 400, error: tgErr };
  }

  const doc = await findByIdOrExternalRef(idOrRef);
  if (!doc) return { ok: false, status: 404, error: "Partner not found" };

  const team = await loadTeam();
  if (d.subadminId !== undefined) {
    if (d.subadminId && !team.some((m) => m.isActive && m.id === d.subadminId)) {
      return { ok: false, status: 400, error: "The chosen sub-admin does not exist or is inactive" };
    }
    doc.createdByAdminId = d.subadminId ? new Types.ObjectId(d.subadminId) : null;
  }

  const oldSlug = doc.slug;
  if (d.slug && d.slug !== oldSlug) {
    if (isReservedSlug(d.slug)) return { ok: false, status: 400, error: `Slug "${d.slug}" is reserved` };
    if (await Partner.exists({ slug: d.slug, _id: { $ne: doc._id } })) {
      return { ok: false, status: 409, error: `Slug "${d.slug}" is already in use` };
    }
    doc.slug = d.slug;
  }
  if (d.name !== undefined) doc.name = d.name;
  if (d.telegramLink !== undefined) doc.telegramLink = d.telegramLink;
  if (d.isActive !== undefined) doc.isActive = d.isActive;
  if (d.instagram !== undefined || d.youtube !== undefined || d.website !== undefined) {
    doc.socialLinks = {
      ...(doc.socialLinks ?? {}),
      ...(d.instagram !== undefined ? { instagram: d.instagram } : {}),
      ...(d.youtube !== undefined ? { youtube: d.youtube } : {}),
      ...(d.website !== undefined ? { website: d.website } : {}),
    };
  }

  await doc.save();
  void invalidatePartnerCache(String(doc._id)).catch(() => {});
  void invalidateAdminTree().catch(() => {});
  try {
    revalidatePath(`/${oldSlug}`);
    if (doc.slug !== oldSlug) revalidatePath(`/${doc.slug}`);
  } catch {
    /* ignore revalidation outside Next runtime */
  }
  return { ok: true, partner: toIbPartnerDto(doc, team) };
}
