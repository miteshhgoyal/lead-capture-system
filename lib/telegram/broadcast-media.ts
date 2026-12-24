/** Photos and videos of AI broadcasts: checking them when a broadcast is made, and showing them again later. */
import type { Types } from "mongoose";
import { fail } from "@/lib/http";
import type { IBroadcast } from "@/lib/models/Broadcast";
import { MediaFile, type IMediaFile } from "@/lib/models/MediaFile";
import { readFile } from "./media";
import { mediaProblem } from "./media-rules";

/** The uploaded files in the chosen order, or why they can't be used. People can only attach what they uploaded themselves. */
export async function checkMedia(ids: string[], ownerAdminId: Types.ObjectId | null): Promise<IMediaFile[] | string> {
  if (!ids.length) return [];
  if (new Set(ids).size !== ids.length) return "The same file is attached twice";
  const files = await loadMedia(ids, { ownerAdminId });
  if (!files) return "An attached file is no longer available. Attach it again.";
  return mediaProblem(files.map((f) => ({ type: f.mime, size: f.size }))) ?? files;
}

/** Every file, in order; null when one is missing. */
export async function loadMedia(ids: string[], extra: { ownerAdminId?: Types.ObjectId | null } = {}): Promise<IMediaFile[] | null> {
  const found = await MediaFile.find({ _id: { $in: ids }, ready: true, ...extra } as never).lean();
  const byId = new Map(found.map((f) => [String(f._id), f as IMediaFile]));
  const files = ids.map((id) => byId.get(id)).filter((f) => !!f);
  return files.length === ids.length ? files : null;
}

/** File number `n` of a broadcast. Supports ranges, which Safari needs to play a video. */
export async function serveMedia(req: Request, b: Pick<IBroadcast, "media"> | null, n: string): Promise<Response> {
  const item = /^\d{1,2}$/.test(n) ? b?.media?.[Number(n)] : undefined;
  const f = item ? await MediaFile.findOne({ _id: item.fileId, ready: true }).lean() : null;
  if (!f) return fail(404, "File not found");
  const data = new Uint8Array(await readFile(f._id));
  const headers: Record<string, string> = { "Content-Type": f.mime, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (!m || (!m[1] && !m[2])) return new Response(data, { headers });
  const start = m[1] ? Number(m[1]) : Math.max(0, data.length - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), data.length - 1) : data.length - 1;
  if (start > end) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${data.length}` } });
  return new Response(data.subarray(start, end + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}` } });
}
