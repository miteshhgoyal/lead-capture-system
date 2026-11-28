import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { partnerOr401 } from "@/lib/partner-auth";
import { hit } from "@/lib/rate-limit";
import { Partner } from "@/lib/models/Partner";
import { openBynixAccount } from "@/lib/bynix";

const BodySchema = z.object({ action: z.enum(["open", "confirm", "reset"]) });

/**
 * Onboarding step "Open Bynix Club account".
 *   open     start opening the account. Today: returns the admin's sign-up link to redirect to.
 *            Later: opens it through the Bynix API with the saved name / email / phone.
 *   confirm  partner says the account is open.
 *   reset    partner made a mistake: back to "not started".
 */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const parsed = BodySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, "Invalid request");
  const { action } = parsed.data;

  const rl = await hit(`bynix_${String(session._id)}`, 20, 3600);
  if (!rl.ok) return fail(429, "Too many attempts. Try again later.");

  await dbConnect();
  const now = new Date();

  if (action === "confirm") {
    if ((session.bynix?.status ?? "not_started") === "not_started") return fail(409, "Open your Bynix account first.");
    await Partner.updateOne({ _id: session._id }, { $set: { "bynix.status": "opened", "bynix.openedAt": now, "bynix.error": null } });
    return json({ ok: true, status: "opened" });
  }
  if (action === "reset") {
    await Partner.updateOne({ _id: session._id }, { $set: { "bynix.status": "not_started", "bynix.openedAt": null } });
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
    return json({ ok: true, mode: "api", status: "opened" });
  }

  const already = session.bynix?.status === "opened";
  await Partner.updateOne(
    { _id: session._id },
    {
      $set: {
        ...(already ? {} : { "bynix.status": "redirected" }),
        "bynix.mode": "redirect",
        "bynix.lastRequestedAt": now,
        "bynix.error": null,
        ...(first ? { "bynix.requestedAt": now } : {}),
      },
      $inc: { "bynix.attempts": 1 },
    }
  );
  return json({ ok: true, mode: "redirect", url: r.url, status: already ? "opened" : "redirected" });
}
