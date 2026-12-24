import { z } from "zod";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { dbConnect } from "@/lib/db";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { DELETE_MAX, deletePosts } from "@/lib/telegram/delete-posts";

export const maxDuration = 300;

const Id = z.string().regex(/^[a-f0-9]{24}$/i);
const Body = z.union([z.object({ ids: z.array(Id).min(1).max(DELETE_MAX) }), z.object({ broadcastId: Id })]);

/** Deletes messages from the partners' channels: chosen ones, or everything of one broadcast. Traders: only their own. */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;
  const b = Body.safeParse(await readJson(req));
  if (!b.success) return fail(400, "Choose the messages to delete");
  await dbConnect();
  return json({ ok: true, ...(await deletePosts(b.data, admin.email, admin.role === "trader" ? admin.email : null)) });
}
