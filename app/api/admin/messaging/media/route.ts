import { z } from "zod";
import { scoped } from "@/lib/admin-route";
import { ownerIdFor } from "@/lib/admin-scope";
import { fail, json, readJson } from "@/lib/http";
import { MediaFile } from "@/lib/models/MediaFile";
import { hit } from "@/lib/rate-limit";
import { MEDIA_TYPES, mediaProblem, PART_BYTES } from "@/lib/telegram/media-rules";

/** Starts an upload; the pieces follow at /media/<id>?part=n. */
export const POST = scoped(async ({ req, admin }) => {
  const b = z.object({ name: z.string().max(200), type: z.string().max(60), size: z.number().int().positive() }).safeParse(await readJson(req));
  if (!b.success) return fail(400, "Invalid file");
  const problem = mediaProblem([b.data]);
  if (problem) return fail(400, problem);
  if (!(await hit(`media_${admin.id}`, 200, 3600)).ok) return fail(429, "Too many uploads. Try again later.");
  const f = await MediaFile.create({ ownerAdminId: ownerIdFor(admin), name: b.data.name.replace(/[^\w.\- ]/g, "_").slice(-80), mime: b.data.type, kind: MEDIA_TYPES[b.data.type], size: b.data.size, parts: Math.ceil(b.data.size / PART_BYTES), expiresAt: new Date(Date.now() + 86_400_000) });
  return json({ ok: true, id: String(f._id), parts: f.parts });
}, { trader: true });
