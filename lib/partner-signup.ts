import { invalidateAdminTree } from "./admin-tree";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { PartnerSignupSchema } from "@/lib/validation/partner-portal";
import { hashPasswordAsync } from "@/lib/admin-auth";
import { createPartnerSession, primePartnerSessionCache } from "@/lib/partner-auth";
import { generatePartnerPage } from "@/lib/page-builder/generate";
import { checkMobile } from "@/lib/validation/contact";
import { claimSignupChannel, pendingSignupChannel } from "@/lib/signup-channel";

export type SignupResult = { ok: true; slug: string } | { ok: false; status: number; error: string };

/** Shared by POST /api/partners/signup and the sign-up Server Action. Rate limiting is the caller's job. */
export async function signupPartner(body: unknown): Promise<SignupResult> {
  const parsed = PartnerSignupSchema.safeParse(body);
  if (!parsed.success) return { ok: false, status: 400, error: parsed.error.issues[0]?.message ?? "Invalid details" };

  const { hp_company, password, loginId, primaryColor, whatsappGroupLink, logoUrl, archetype, brief, channelToken, ...rest } = parsed.data;
  if (hp_company && hp_company.trim()) return { ok: true, slug: rest.slug }; // bot: fake success
  const mobile = checkMobile(rest.phoneCountryCode, rest.phoneNumber);
  if (!mobile.ok) return { ok: false, status: 400, error: mobile.error };
  rest.phoneNumber = mobile.number;

  await dbConnect();
  const resolvedLoginId = (loginId || rest.email).toLowerCase();

  const [conflict, passwordHash] = await Promise.all([
    Partner.findOne({ $or: [{ slug: rest.slug }, { loginId: resolvedLoginId }] })
      .select("slug loginId")
      .lean(),
    hashPasswordAsync(password),
  ]);
  if (conflict?.slug === rest.slug) return { ok: false, status: 409, error: `The link "${rest.slug}" is already taken. Pick another.` };
  if (conflict) return { ok: false, status: 409, error: "That login ID / email is already in use." };

  try {
    // A channel we made for this sign-up: its link is ours to set, not the browser's.
    const made = channelToken ? await pendingSignupChannel(channelToken) : null;
    if (made) rest.telegramLink = made.link;
    const partner = await Partner.create({
      ...rest,
      whatsappGroupLink: whatsappGroupLink || undefined,
      logoUrl: logoUrl || undefined,
      theme: { primaryColor },
      isActive: true,
      loginId: resolvedLoginId,
      passwordHash,
      createdBy: "self-signup",
      // Layout, copy, theme and section order are randomised once here, like admin-created partners.
      ...generatePartnerPage(
        { theme: { primaryColor }, name: rest.name, tagline: rest.tagline, colorMode: rest.colorMode },
        {
          pro: true,
          archetype: archetype ?? brief?.archetype ?? "webinar",
          brief,
        }
      ),
    });

    // The page exists either way: a failed connection can be redone from the portal.
    if (made) await claimSignupChannel(channelToken!, partner).catch((e) => console.error("[partners/signup] channel", e instanceof Error ? e.message : e));
    void invalidateAdminTree().catch(() => {});
    await Promise.all([
      createPartnerSession({ _id: partner._id, passwordHash }),
      primePartnerSessionCache(partner.toObject()),
    ]);
    return { ok: true, slug: partner.slug };
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return { ok: false, status: 409, error: "That link or login ID is already taken." };
    console.error("[partners/signup]", e);
    return { ok: false, status: 500, error: "Could not create your page. Please try again." };
  }
}
