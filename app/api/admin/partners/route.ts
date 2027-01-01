import { NextResponse } from "next/server";
import { cachedRead } from "@/lib/api-cache";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { Lead } from "@/lib/models/Lead";
import { PartnerSchema, isReservedSlug } from "@/lib/validation/partner";
import { isSubadmin, requireAdmin, type AdminClaims } from "@/lib/admin-auth";
import { creatorAdminId, getScope, partnerScope } from "@/lib/admin-scope";
import { invalidateAdminTree } from "@/lib/admin-tree";
import { AdminUser } from "@/lib/models/AdminUser";
import { generatePartnerPage } from "@/lib/page-builder/generate";
import { isProLibraryEnabled } from "@/lib/page-builder/flags";
import { getRevenueForPartners, shareOf } from "@/lib/partner-revenue";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { checkMobile } from "@/lib/validation/contact";
import { claimSignupChannel, pendingSignupChannel } from "@/lib/signup-channel";
import { emailVerified, phoneVerified, verificationPolicy } from "@/lib/contact-verification";

/** Page designs: about 15 KB per partner and only needed by the Design tab, which loads one partner (GET /api/admin/partners/[id]). */
const HEAVY = "-layoutConfig -originalLayoutConfig -sectionHistory -contentConfig -sectionOrder -heroMedia -brief -artDirection -variantConfig -seed -archetype -templateId";

async function listPartners(admin: AdminClaims) {
  await dbConnect();

  const [partners, admins] = await Promise.all([
    partnerScope(admin).then((f) => Partner.find(f).select(HEAVY).sort({ createdAt: -1 }).lean()),
    AdminUser.find({}).select("name email role").lean(),
  ]);
  const adminNames = new Map(admins.map((a) => [String(a._id), { name: a.name || a.email, role: a.role }]));

  const now = Date.now();
  const sevenDaysAgo = new Date(now - 7 * 24 * 3600 * 1000);
  const thirtyDaysAgo = new Date(now - 30 * 24 * 3600 * 1000);

  // Lead stats per partner slug (replaces the old Partner Performance page)
  const [stats, revenue, channels] = await Promise.all([
    Lead.aggregate([
      {
        $group: {
          _id: "$partnerSlug",
          total: { $sum: 1 },
          last7Days: { $sum: { $cond: [{ $gte: ["$createdAt", sevenDaysAgo] }, 1, 0] } },
          last30Days: { $sum: { $cond: [{ $gte: ["$createdAt", thirtyDaysAgo] }, 1, 0] } },
          joined: { $sum: { $cond: [{ $eq: ["$status", "joined"] }, 1, 0] } },
        },
      },
    ]),
    getRevenueForPartners(),
    TelegramGroup.aggregate<{ _id: unknown; active: number; primary: number; lastSentAt: Date | null; sent: number }>([
      { $match: { active: true } },
      {
        $group: {
          _id: "$partnerId",
          active: { $sum: 1 },
          primary: { $sum: { $cond: ["$isPrimary", 1, 0] } },
          lastSentAt: { $max: "$lastSentAt" },
          sent: { $sum: { $ifNull: ["$sentCount", 0] } },
        },
      },
    ]),
  ]);
  const chMap = new Map(channels.map((c) => [String(c._id), c]));
  const policy = await verificationPolicy();
  const statMap = new Map<string, { total: number; last7Days: number; last30Days: number; joined: number }>();
  for (const item of stats) if (item._id) statMap.set(item._id, item);

  const enriched = partners.map((p) => {
    const st = statMap.get(p.slug);
    const rev = revenue.byPartner.get(p._id.toString());
    const totalRevenue = rev?.totalRevenue ?? 0;
    const sharePercent = p.sharePercent ?? 0;
    const ch = chMap.get(p._id.toString());
    const onboarding = {
      contact: !!(p.email && p.phoneCountryCode && p.phoneNumber) && (!policy.phone || phoneVerified(p)) && (!policy.email || emailVerified(p)),
      phoneVerified: phoneVerified(p),
      emailVerified: emailVerified(p),
      telegram: (ch?.primary ?? 0) > 0,
      bynix: p.bynix?.status ?? "not_started",
      club: p.club?.status ?? "not_started",
      clubAccountId: p.club?.externalId ?? null,
      clubError: p.club?.error ?? null,
      leads: (st?.total ?? 0) > 0,
    };
    const creatorId = p.createdByAdminId ? String(p.createdByAdminId) : null;
    return {
      ...p,
      themeConfig: p.themeConfig?.styleId ? { styleId: p.themeConfig.styleId } : null,
      _id: p._id.toString(),
      createdByAdminId: creatorId,
      createdByName: creatorId && adminNames.get(creatorId)?.role === "subadmin" ? adminNames.get(creatorId)!.name : null,
      onboarding,
      onboardingDone: [onboarding.contact, onboarding.telegram, onboarding.bynix === "opened", onboarding.club === "opened", onboarding.leads].filter(Boolean).length,
      telegram: {
        channels: ch?.active ?? 0,
        primary: (ch?.primary ?? 0) > 0,
        sent: ch?.sent ?? 0,
        lastSentAt: ch?.lastSentAt ? ch.lastSentAt.toISOString() : null,
      },
      leadsCount: st?.total ?? 0,
      last7Days: st?.last7Days ?? 0,
      last30Days: st?.last30Days ?? 0,
      joinedCount: st?.joined ?? 0,
      revenue: totalRevenue,
      payingCustomers: rev?.payingCustomers ?? 0,
      sharePercent,
      shareValue: shareOf(totalRevenue, sharePercent),
    };
  });

  return {
    ok: true,
    partners: enriched,
    revenueAvailable: revenue.available,
    revenueReason: revenue.reason ?? null,
    proEnabled: isProLibraryEnabled(),
    viewer: { role: admin.role, name: admin.name ?? admin.email },
    // Only the sub-admins this viewer may see.
    creators: (await getScope(admin)).team.map((m) => ({ id: m.id, name: m.name, role: "subadmin" })),
  };
}

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin();
    return NextResponse.json(await cachedRead(req, admin, () => listPartners(admin)));
  } catch (error: any) {
    if (error?.status === 401) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    console.error("[api/admin/partners GET] Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to fetch partners" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    const parsed = PartnerSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        { ok: false, error: issue ? issue.message : "Invalid partner data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    // Revenue share is set by full admins only.
    if (isSubadmin(admin)) delete (data as { sharePercent?: number }).sharePercent;
    const mobile = checkMobile(data.phoneCountryCode, data.phoneNumber);
    if (!mobile.ok) return NextResponse.json({ ok: false, error: mobile.error }, { status: 400 });
    data.phoneNumber = mobile.number;
    const slug = data.slug.toLowerCase().trim();

    if (isReservedSlug(slug)) {
      return NextResponse.json(
        { ok: false, error: `Slug "${slug}" is reserved for system use` },
        { status: 400 }
      );
    }

    await dbConnect();

    // Check uniqueness
    const existing = await Partner.findOne({ slug }).lean();
    if (existing) {
      return NextResponse.json(
        { ok: false, error: `A partner with slug "${slug}" already exists` },
        { status: 409 }
      );
    }

    // A channel made with "Create channel instantly", if the form still links to it.
    const channelToken = typeof body.channelToken === "string" ? body.channelToken : "";
    const channel = channelToken ? await pendingSignupChannel(channelToken) : null;

    // Randomize the landing page once, at creation. Page views only ever read what is saved here.
    const partner = await Partner.create({
      ...data,
      slug,
      createdBy: admin.email,
      createdByAdminId: creatorAdminId(admin),
      ...generatePartnerPage(data, {
        pro: true,
        archetype: data.archetype ?? data.brief?.archetype ?? "webinar",
        brief: data.brief,
      }),
    });

    // The partner exists either way: a failed connection can be redone from their portal.
    if (channel?.link === partner.telegramLink) {
      await claimSignupChannel(channelToken, partner).catch((e) => console.error("[api/admin/partners POST] channel", e instanceof Error ? e.message : e));
    }
    void invalidateAdminTree().catch(() => {});

    // On-demand revalidation for instant zero-redeploy updates
    try {
      revalidatePath(`/${slug}`);
      revalidatePath("/");
    } catch {
      // Ignore cache revalidation errors if any
    }

    return NextResponse.json({
      ok: true,
      partner: {
        ...partner.toObject(),
        _id: partner._id.toString(),
      },
    });
  } catch (error: any) {
    if (error?.status === 401) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    console.error("[api/admin/partners POST] Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to create partner" }, { status: 500 });
  }
}
