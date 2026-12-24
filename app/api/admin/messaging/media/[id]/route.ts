import { isId, scoped } from "@/lib/admin-route";
import { ownerFilter, ownerIdFor } from "@/lib/admin-scope";
import { fail, json } from "@/lib/http";
import { MediaFile, MediaPart } from "@/lib/models/MediaFile";
import { matchesType, readFile } from "@/lib/telegram/media";
import { PART_BYTES } from "@/lib/telegram/media-rules";

export const PUT = scoped<{ id: string }>(async ({ req, sp, admin, params }) => {
  const f = isId(params.id) ? await MediaFile.findOne({ _id: params.id, ownerAdminId: ownerIdFor(admin), ready: false }).lean() : null;
  if (!f) return fail(404, "Upload not found");
  const n = Number(sp.get("part"));
  if (!Number.isInteger(n) || n < 0 || n >= f.parts) return fail(400, "Invalid part");
  if (Number(req.headers.get("content-length")) > PART_BYTES) return fail(413, "Part too large");
  const data = Buffer.from(await req.arrayBuffer());
  if (data.length !== (n === f.parts - 1 ? f.size - n * PART_BYTES : PART_BYTES)) return fail(400, "The upload was cut off. Try again.");
  if (n === 0 && !matchesType(data, f.mime)) return fail(400, "This file is damaged or not the type it claims to be");
  await MediaPart.updateOne({ fileId: f._id, n }, { $set: { data, expiresAt: f.expiresAt } }, { upsert: true });
  const done = (await MediaPart.countDocuments({ fileId: f._id })) === f.parts;
  if (done) await MediaFile.updateOne({ _id: f._id }, { $set: { ready: true } });
  return json({ ok: true, ready: done });
}, { trader: true });

/** Preview in the history. */
export const GET = scoped<{ id: string }>(async ({ params, scope }) => {
  const f = isId(params.id) ? await MediaFile.findOne({ $and: [{ _id: params.id, ready: true }, ownerFilter(scope)] } as never).lean() : null;
  if (!f) return fail(404, "File not found");
  return new Response(new Uint8Array(await readFile(f._id)), { headers: { "Content-Type": f.mime, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
});
