import { isValidObjectId } from "mongoose";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { partnerOr401 } from "@/lib/partner-auth";
import { disconnectTelegramGroup } from "@/lib/telegram/disconnect";

/** Partner disconnects one of their channels. Body `{ force: true }` disconnects even if Telegram doesn't answer. */
export async function POST(req: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const partner = await partnerOr401();
  if (partner instanceof Response) return partner;

  const { id } = await props.params;
  if (!isValidObjectId(id)) return fail(404, "not_found");
  const body = (await readJson(req)) as { force?: unknown } | null;

  const r = await disconnectTelegramGroup(id, "disconnected_by_partner", { force: body?.force === true, partnerId: partner._id });
  if (!r.ok) return fail(r.status, r.code, { message: r.message });
  return json({ ok: true, botLeft: r.botLeft });
}
