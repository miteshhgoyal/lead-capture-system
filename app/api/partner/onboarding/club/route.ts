import { fail, json, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { invalidatePartnerCache, partnerOr401 } from "@/lib/partner-auth";
import { hit } from "@/lib/rate-limit";
import { Partner, type IPartner } from "@/lib/models/Partner";
import { missingClubDetails, openClubAccount } from "@/lib/club";

export const maxDuration = 60;
/** A `pending` older than this belongs to a request that died: it can be retried. */
const STALE_PENDING_MS = 2 * 60 * 1000;

/** "Open club account": sends the partner's details to the admin's account API and waits for `{ success: true }`. */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const rl = await hit(`club_${String(session._id)}`, 10, 3600);
  if (!rl.ok) return fail(429, "Too many attempts. Try again later.");

  const missing = missingClubDetails(session);
  if (missing.length) return fail(400, `Add your ${missing.join(", ")} first (step 1).`);

  await dbConnect();
  const now = new Date();
  // Claim the step so a double click cannot call the API twice at once.
  const claimed = await Partner.findOneAndUpdate(
    {
      _id: session._id,
      "club.status": { $ne: "opened" },
      $or: [{ "club.status": { $ne: "pending" } }, { "club.requestedAt": { $lt: new Date(now.getTime() - STALE_PENDING_MS) } }],
    },
    { $set: { "club.status": "pending", "club.requestedAt": now, "club.error": null }, $inc: { "club.attempts": 1 } },
    { returnDocument: "after" }
  ).lean<IPartner | null>();
  if (!claimed) {
    const cur = await Partner.findById(session._id).select("club").lean();
    if (cur?.club?.status === "opened") return json({ ok: true, status: "opened", alreadyOpened: true });
    return fail(409, "Your account is already being opened. Please wait a moment.");
  }

  const r = await openClubAccount(claimed);
  if (r.ok) {
    await Partner.updateOne(
      { _id: session._id },
      { $set: { "club.status": "opened", "club.openedAt": new Date(), "club.externalId": r.externalId, "club.message": r.message, "club.error": null, "club.lastHttpStatus": r.httpStatus } }
    );
    await invalidatePartnerCache(session._id);
    return json({ ok: true, status: "opened", accountId: r.externalId, message: r.message });
  }
  await Partner.updateOne(
    { _id: session._id },
    { $set: { "club.status": r.configError ? "not_started" : "failed", "club.error": r.error, "club.lastHttpStatus": r.httpStatus } }
  );
  await invalidatePartnerCache(session._id);
  return fail(r.status, r.error);
}
