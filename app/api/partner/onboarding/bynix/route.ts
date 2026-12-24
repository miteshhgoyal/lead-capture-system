import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { invalidatePartnerCache, partnerOr401 } from "@/lib/partner-auth";
import { clientIp, hit } from "@/lib/rate-limit";
import { dayOf } from "@/lib/app-time";
import { BynixSignup, LinkClick } from "@/lib/models/Tracking";
import { recordBynixSignup, visitorHash } from "@/lib/tracking";
import { Partner } from "@/lib/models/Partner";
import { openBynixAccount } from "@/lib/bynix";

import { bynixReferral } from "@/lib/validation/partner-portal";

const BodySchema = z.object({ action: z.enum(["open", "confirm", "reset"]), referral: bynixReferral.optional() });

/**
 * Onboarding step "Open Bynix Club account".
 *   open     start opening the account. Today: returns the nearest sign-up link above them to redirect to.
 *            Later: opens it through the Bynix API with the saved name / email / phone.
 *   confirm  partner says the account is open, optionally with their Bynix referral code / link (saved for later).
 *   reset    partner made a mistake: back to "not started".
 */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const parsed = BodySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, "Invalid request");
  const { action, referral } = parsed.data;

  const rl = await hit(`bynix_${String(session._id)}`, 20, 3600);
  if (!rl.ok) return fail(429, "Too many attempts. Try again later.");

  await dbConnect();
  const now = new Date();

  if (action === "confirm") {
    if ((session.bynix?.status ?? "not_started") === "not_started" && !referral) return fail(409, "Create your Bynix account first.");
    await Partner.updateOne(
      { _id: session._id },
      { $set: { "bynix.status": "opened", "bynix.openedAt": session.bynix?.openedAt ?? now, "bynix.error": null, ...(referral ? { bynixReferralLink: referral } : {}) } }
    );
    // Counts for the link they were sent to. Accounts opened without one of our links are not attributed.
    if (session.bynix?.linkOwner) await recordBynixSignup({ key: `partner:${String(session._id)}`, linkOwner: session.bynix.linkOwner, partnerId: session._id });
    await invalidatePartnerCache(session._id);
    return json({ ok: true, status: "opened", referralSaved: !!referral });
  }
  if (action === "reset") {
    await Partner.updateOne({ _id: session._id }, { $set: { "bynix.status": "not_started", "bynix.openedAt": null } });
    await BynixSignup.deleteOne({ key: `partner:${String(session._id)}` });
    await invalidatePartnerCache(session._id);
    return json({ ok: true, status: "not_started" });
  }

  const r = await openBynixAccount(session);
  if (!r.ok) {
    if (r.status >= 500) await Partner.updateOne({ _id: session._id }, { $set: { "bynix.error": r.error } });
    return fail(r.status, r.error);
  }

  const first = !session.bynix?.requestedAt;
  if (r.mode === "api") {
    await Partner.updateOne(
      { _id: session._id },
      {
        $set: { "bynix.status": "opened", "bynix.mode": "api", "bynix.externalId": r.externalId, "bynix.openedAt": now, "bynix.lastRequestedAt": now, "bynix.error": null, ...(first ? { "bynix.requestedAt": now } : {}) },
        $inc: { "bynix.attempts": 1 },
      }
    );
    await invalidatePartnerCache(session._id);
    return json({ ok: true, mode: "api", status: "opened" });
  }

  const already = session.bynix?.status === "opened";
  await Partner.updateOne(
    { _id: session._id },
    {
      $set: {
        ...(already ? {} : { "bynix.status": "redirected" }),
        "bynix.mode": "redirect",
        "bynix.linkOwner": r.owner,
        "bynix.lastRequestedAt": now,
        "bynix.error": null,
        ...(first ? { "bynix.requestedAt": now } : {}),
      },
      $inc: { "bynix.attempts": 1 },
    }
  );
  await invalidatePartnerCache(session._id);
  await LinkClick.create({
    kind: "bynix", via: "portal", partnerId: session._id, ownerAdminId: session.createdByAdminId ?? null, linkOwner: r.owner,
    visitor: visitorHash(clientIp(req), req.headers.get("user-agent") ?? "", dayOf(now)),
  }).catch(() => null);
  return json({ ok: true, mode: "redirect", url: r.url, status: already ? "opened" : "redirected" });
}
