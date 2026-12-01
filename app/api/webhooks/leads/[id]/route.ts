import { timingSafeEqual } from "node:crypto";
import { isValidObjectId } from "mongoose";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import { LeadWebhook } from "@/lib/models/LeadWebhook";
import { Partner } from "@/lib/models/Partner";
import { normalizePhone } from "@/lib/validation/lead";
import { hit } from "@/lib/rate-limit";
import { triggerLeadAutomations } from "@/lib/automations";
import { phoneForms } from "@/lib/partner-revenue";
import { json, fail } from "@/lib/http";

/**
 * Inbound lead webhook. POST /api/webhooks/leads/<id>
 * Secret: header `x-webhook-secret: <secret>` (or `Authorization: Bearer <secret>`, or `secret` in body/query).
 * Body: JSON or form data. Needs name + phone; email, country_code, age, profession, capital, country, utm_* optional.
 */
async function readBody(req: Request): Promise<Record<string, unknown>> {
  const ct = req.headers.get("content-type") || "";
  try {
    if (ct.includes("application/json")) return ((await req.json()) ?? {}) as Record<string, unknown>;
    if (ct.includes("form")) return Object.fromEntries((await req.formData()).entries()) as Record<string, unknown>;
    const text = await req.text();
    try { return JSON.parse(text); } catch { return Object.fromEntries(new URLSearchParams(text)); }
  } catch {
    return {};
  }
}

const pick = (b: Record<string, unknown>, ...keys: string[]): string => {
  for (const k of keys) {
    const v = b[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
};

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function POST(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await props.params;
    if (!isValidObjectId(id)) return fail(404, "Webhook not found");

    const rl = await hit(`wh_${id}`, 120, 60);
    if (!rl.ok) return fail(429, "Too many requests");

    const body = await readBody(req);
    const url = new URL(req.url);
    const auth = req.headers.get("authorization") || "";
    const given =
      req.headers.get("x-webhook-secret") ||
      (auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "") ||
      pick(body, "secret") ||
      url.searchParams.get("secret") ||
      "";

    await dbConnect();
    const hook = await LeadWebhook.findById(id);
    if (!hook || !hook.isActive) return fail(404, "Webhook not found");
    if (!given || !safeEq(given, hook.secret)) return fail(401, "Invalid secret");

    const first = pick(body, "first_name", "firstName");
    const last = pick(body, "last_name", "lastName");
    const name = pick(body, "name", "full_name", "fullName") || `${first} ${last}`.trim();
    const rawPhone = pick(body, "phone", "mobile", "phone_number", "phoneNumber", "whatsapp", "contact");
    const countryCode = pick(body, "countryCode", "country_code") || "+91";
    if (!name) return fail(400, "name is required");
    if (!rawPhone || rawPhone.replace(/\D/g, "").length < 7) return fail(400, "valid phone is required");

    const phone = normalizePhone(rawPhone, countryCode);
    const email = pick(body, "email").toLowerCase();
    const ageNum = Number(pick(body, "age"));
    const age = Number.isFinite(ageNum) && ageNum >= 18 && ageNum <= 80 ? ageNum : undefined;

    let partnerId = null, partnerSlug = "direct", partnerName = hook.tag;
    if (hook.partnerId) {
      const p = await Partner.findById(hook.partnerId).select("slug name").lean();
      if (p) { partnerId = p._id; partnerSlug = p.slug; partnerName = p.name; }
    }

    // Same person (by phone) already a lead: keep the original owner, just count the repeat.
    const forms = phoneForms([phone]);
    const existing = await Lead.findOne({ phone: { $in: forms.length ? forms : [phone] } }).sort({ createdAt: 1, _id: 1 });
    hook.lastLeadAt = new Date();
    await hook.save();
    if (existing) {
      existing.isDuplicate = true;
      existing.duplicateCount = (existing.duplicateCount || 0) + 1;
      await existing.save();
      return json({ ok: true, duplicate: true, leadId: existing._id.toString() });
    }

    const lead = await Lead.create({
      name,
      phone,
      countryCode,
      email: email || undefined,
      age,
      profession: pick(body, "profession", "occupation") || undefined,
      capital: pick(body, "capital", "investment", "budget") || undefined,
      country: pick(body, "country") || "India",
      partnerId,
      partnerSlug,
      partnerName,
      source: "webhook",
      webhookId: hook._id,
      webhookTag: hook.tag,
      utm_source: pick(body, "utm_source") || undefined,
      utm_medium: pick(body, "utm_medium") || undefined,
      utm_campaign: pick(body, "utm_campaign") || undefined,
      utm_term: pick(body, "utm_term") || undefined,
      utm_content: pick(body, "utm_content") || undefined,
      status: "new",
      notes: pick(body, "notes", "message") || "",
      isDuplicate: false,
      duplicateCount: 0,
    });

    try { await triggerLeadAutomations(lead.toObject()); } catch (e) { console.error("[webhooks/leads] automation", e); }

    return json({ ok: true, duplicate: false, leadId: lead._id.toString() });
  } catch (error) {
    console.error("[api/webhooks/leads] Error:", error);
    return fail(500, "Failed to save lead");
  }
}
