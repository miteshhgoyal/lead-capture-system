import { fail, json, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { invalidatePartnerCache, partnerOr401 } from "@/lib/partner-auth";
import { Partner } from "@/lib/models/Partner";

/** The partner copied their page link from onboarding: the last setup step is done (kept, so it never comes back). */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;
  await dbConnect();
  await Partner.updateOne({ _id: session._id, linkSharedAt: null }, { $set: { linkSharedAt: new Date() } });
  await invalidatePartnerCache(session._id);
  return json({ ok: true });
}
