import { isValidObjectId } from "mongoose";
import { requireFullAdmin } from "@/lib/admin-auth";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { disconnectTelegramGroup } from "@/lib/telegram/disconnect";

/** Admin disconnects any partner's channel. Body `{ force: true }` disconnects even if Telegram doesn't answer. */
export async function POST(req: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  try {
    await requireFullAdmin();
  } catch (e) {
    const st = (e as { status?: number }).status === 403 ? 403 : 401;
    return fail(st, st === 403 ? "forbidden" : "unauthorized");
  }
  const { id } = await props.params;
  if (!isValidObjectId(id)) return fail(404, "not_found");
  const body = (await readJson(req)) as { force?: unknown } | null;

  try {
    const r = await disconnectTelegramGroup(id, "disconnected_by_admin", { force: body?.force === true });
    if (!r.ok) return fail(r.status, r.code, { message: r.message });
    return json({ ok: true, botLeft: r.botLeft });
  } catch (e) {
    console.error("[admin/telegram/disconnect]", e);
    return fail(500, "server_error", { message: "Could not disconnect the channel. Please try again." });
  }
}
