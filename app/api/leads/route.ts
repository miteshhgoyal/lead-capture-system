import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import { Partner } from "@/lib/models/Partner";
import { getSettings } from "@/lib/settings";
import { cacheDel, cacheDelPrefix } from "@/lib/redis";
import { LeadFormSchema, normalizePhone, resolveLeadState } from "@/lib/validation/lead";
import { hit, clientIp } from "@/lib/rate-limit";
import { triggerLeadAutomations } from "@/lib/automations";
import { phoneForms } from "@/lib/partner-revenue";
import { partnerDashKey } from "@/lib/partner-auth";
import { sourceOfLead } from "@/lib/tracking";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

function jsonResponse(body: unknown, init?: ResponseInit) {
  const headers = new Headers(CORS_HEADERS);
  new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
  return NextResponse.json(body, { ...init, headers });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
  try {
    let json: unknown;
    try {
      json = await req.json();
    } catch {
      return jsonResponse({ ok: false, error: "Request body must be valid JSON" }, { status: 400 });
    }

    const body = typeof json === "object" && json !== null && !Array.isArray(json)
      ? (json as Record<string, unknown>)
      : null;

    // Honeypot check: bots fill hidden inputs.
    if (body?.hp_company && String(body.hp_company).trim().length > 0) {
      // Fake success for bots
      return jsonResponse({ ok: true, success: true });
    }

    // Shared validation also enforces every required field before touching the database.
    const parsed = LeadFormSchema.safeParse(json);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return jsonResponse(
        { ok: false, error: issue ? issue.message : "Invalid form submission" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const stateCheck = resolveLeadState(data.country, data.state);
    if (!stateCheck.ok) return jsonResponse({ ok: false, error: "Please select your state" }, { status: 400 });
    const leadState = stateCheck.state;
    const ip = clientIp(req);

    // Rate limiting: 10 lead submissions per 60s per IP.
    const rl = await hit(`lead_${ip}`, 10, 60);
    if (!rl.ok) {
      return jsonResponse(
        { ok: false, error: "Too many submissions. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
      );
    }

    await dbConnect();

    // 4. Server-Side Partner Resolution (Never trust client body alone)
    let partnerId = null;
    let partnerSlug = "direct";
    let partnerName = "Direct";
    let source: "partner-page" | "direct" = "direct";
    let telegramLink = "";
    let whatsappLink = "";
    let partnerTelegram = "";
    let partnerWhatsapp = "";

    const requestedSlug = data.partnerSlug?.trim().toLowerCase() ?? "";
    const [partner, siteSettings] = await Promise.all([
      requestedSlug && requestedSlug !== "direct"
        ? Partner.findOne({ slug: requestedSlug, isActive: true })
            .select("_id slug name telegramLink whatsappGroupLink")
            .lean()
        : Promise.resolve(null),
      getSettings(),
    ]);

    if (partner) {
      partnerId = partner._id;
      partnerSlug = partner.slug;
      partnerName = partner.name;
      source = "partner-page";
      partnerTelegram = partner.telegramLink || "";
      partnerWhatsapp = partner.whatsappGroupLink || "";
    }

    // Community links shown after submit: the partner's own, else the site defaults.
    telegramLink = partnerTelegram || siteSettings.defaultTelegramLink || "https://t.me/onestockacademy";
    whatsappLink = partnerWhatsapp || siteSettings.defaultWhatsappLink || "";

    // 5. Phone Normalization (E.164)
    const normalizedPhone = normalizePhone(data.phone, data.countryCode);
    const normalizedEmail = data.email.toLowerCase().trim();

    // 6. Technical Metadata (Device detection from User-Agent)
    const userAgent = req.headers.get("user-agent") || "";
    let device: "desktop" | "mobile" | "tablet" = "desktop";
    if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
      device = "tablet";
    } else if (/mobile|iphone|ipod|android|blackberry|opera mini|windows phone/i.test(userAgent)) {
      device = "mobile";
    }

    // 7. Duplicate Detection, by PHONE only (payments are matched by phone, so the phone is the person).
    //    One person belongs to ONE partner: the first partner whose form they filled. Phone already a lead of any
    //    partner -> stays that partner's lead (no new lead for this one). Otherwise the same-partner duplicate check.
    //    Direct sign-ups never block a partner.
    const forms = phoneForms([normalizedPhone]);
    const sameperson = { phone: { $in: forms.length ? forms : [normalizedPhone] } };
    // Both lookups run in parallel (one round trip instead of two).
    const [owned, samePartner] = await Promise.all([
      Lead.findOne({ partnerSlug: { $ne: "direct" }, ...sameperson }).sort({ createdAt: 1, _id: 1 }),
      Lead.findOne({ partnerSlug, ...sameperson }),
    ]);
    const existing = owned ?? samePartner;
    const otherOwner = !!existing && existing.partnerSlug !== partnerSlug;

    let leadDoc;
    // Which tracking link (and channel) brought them. Never a reason to lose a registration.
    const tracked = await sourceOfLead(data.landingUrl, partnerId).catch(() => null);

    if (existing) {
      // Update existing record, mark as duplicate, bump duplicateCount
      existing.name = data.name;
      existing.age = data.age;
      existing.profession = data.profession;
      existing.capital = data.capital;
      existing.country = data.country;
      existing.state = leadState;
      existing.experience = data.experience;
      existing.isDuplicate = true;
      existing.duplicateCount = (existing.duplicateCount || 0) + 1;
      // Attribution (where they first came from) is never overwritten by another partner's page.
      if (!otherOwner) {
        if (data.utm_source) existing.utm_source = data.utm_source;
        if (data.utm_medium) existing.utm_medium = data.utm_medium;
        if (data.utm_campaign) existing.utm_campaign = data.utm_campaign;
        if (data.referrer) existing.referrer = data.referrer;
        if (data.landingUrl) existing.landingUrl = data.landingUrl;
      }
      existing.ip = ip;
      existing.userAgent = userAgent;
      existing.device = device;

      leadDoc = await existing.save();
    } else {
      // Create new lead
      leadDoc = await Lead.create({
        name: data.name,
        phone: normalizedPhone,
        countryCode: data.countryCode,
        email: normalizedEmail,
        age: data.age,
        profession: data.profession,
        capital: data.capital,
        country: data.country,
        state: leadState,
        experience: data.experience,
        partnerId,
        partnerSlug,
        partnerName,
        source,
        utm_source: data.utm_source,
        utm_medium: data.utm_medium,
        utm_campaign: data.utm_campaign,
        utm_term: data.utm_term,
        utm_content: data.utm_content,
        referrer: data.referrer,
        landingUrl: data.landingUrl,
        trackingLinkId: tracked?.linkId ?? null,
        trackingChannelId: tracked?.channelId ?? null,
        ip,
        userAgent,
        device,
        status: "new",
        notes: "",
        isDuplicate: false,
        duplicateCount: 0,
      });
    }

    // 8. Fire automation stub & invalidate stats/state caches
    // Off the response path: the visitor gets their confirmation without waiting on cache housekeeping.
    const ownerId = existing?.partnerId ?? partnerId;
    void Promise.all([
      triggerLeadAutomations(leadDoc.toObject()),
      cacheDelPrefix("admin:stats:"),
      cacheDel(
        "leads:states:all",
        ...(partnerId ? [`leads:states:${String(partnerId)}`, partnerDashKey(partnerId)] : []),
        ...(ownerId && String(ownerId) !== String(partnerId) ? [partnerDashKey(ownerId)] : [])
      ),
    ]).catch((err) => console.error("[leads] post-submit tasks", err));

    return jsonResponse({
      ok: true,
      leadId: leadDoc._id.toString(),
      isDuplicate: leadDoc.isDuplicate,
      partnerSlug,
      partnerName,
      telegramLink,
      whatsappLink,
    });
  } catch (error) {
    console.error("[api/leads] Error saving lead:", error);
    return jsonResponse(
      { ok: false, error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
