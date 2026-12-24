import type { Types } from "mongoose";
import type { TgMessage } from "@/bot/telegram";
import { MediaFile, MediaPart, type IMediaFile } from "@/lib/models/MediaFile";
import { callBot } from "./bots";

/** Does the content match the claimed type? */
export function matchesType(head: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (mime === "image/png") return head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/gif") return /^GIF8[79]a/.test(head.toString("latin1", 0, 6));
  if (mime === "image/webp") return head.toString("latin1", 0, 4) === "RIFF" && head.toString("latin1", 8, 12) === "WEBP";
  return ["ftyp", "moov", "mdat", "wide", "free"].includes(head.toString("latin1", 4, 8));
}
export async function readFile(id: Types.ObjectId): Promise<Buffer> {
  const parts = await MediaPart.find({ fileId: id }).sort({ n: 1 });
  return Buffer.concat(parts.map((p) => p.data));
}
/** Keeps files until the message is long done (history and retries), then they expire. */
export async function keepFiles(ids: string[], until: Date): Promise<void> {
  await MediaFile.updateMany({ _id: { $in: ids } }, { $set: { expiresAt: until } });
  await MediaPart.updateMany({ fileId: { $in: ids } }, { $set: { expiresAt: until } });
}

const METHOD = { photo: "sendPhoto", video: "sendVideo", animation: "sendAnimation" } as const;
type Sent = TgMessage & { photo?: { file_id: string }[]; video?: { file_id: string }; animation?: { file_id: string }; document?: { file_id: string } };
const idIn = (m: Sent) => m.photo?.at(-1)?.file_id ?? m.video?.file_id ?? m.animation?.file_id ?? m.document?.file_id;

/** Sends the files of one message and returns the id of each post (an album is one post per file). The first recipient of each bot uploads them; the rest reuse Telegram's ids. */
export function mediaSender(files: IMediaFile[]) {
  const ids = new Map<string, string[]>();
  const first = new Map<string, Promise<unknown>>();
  for (const f of files) for (const [bot, id] of Object.entries(f.fileIds ?? {})) ids.set(bot, [...(ids.get(bot) ?? []), id]);
  const known = (bot: string) => (ids.get(bot)?.length === files.length ? ids.get(bot)! : null);

  const post = async (botKey: string, chatId: string, caption: string, have: string[] | null): Promise<number[]> => {
    const form = new FormData();
    form.set("chat_id", chatId);
    const refs = await Promise.all(files.map(async (f, i) => {
      if (have) return have[i];
      form.set(`file${i}`, new Blob([new Uint8Array(await readFile(f._id))], { type: f.mime }), f.name || `file${i}`);
      return `attach://file${i}`;
    }));
    let sent: Sent[];
    if (files.length === 1) {
      form.set(files[0].kind, refs[0]);
      if (caption) form.set("caption", caption);
      sent = [await callBot<Sent>(botKey, METHOD[files[0].kind], form, 180_000)];
    } else {
      form.set("media", JSON.stringify(files.map((f, i) => ({ type: f.kind, media: refs[i], ...(i === 0 && caption ? { caption } : {}) }))));
      sent = await callBot<Sent[]>(botKey, "sendMediaGroup", form, 180_000);
    }
    const got = sent.map(idIn);
    if (!have && got.length === files.length && got.every(Boolean)) {
      ids.set(botKey, got as string[]);
      await Promise.all(files.map((f, i) => MediaFile.updateOne({ _id: f._id }, { $set: { [`fileIds.${botKey}`]: got[i] } }))).catch(() => undefined);
    }
    return sent.map((m) => m.message_id);
  };

  return async (botKey: string, chatId: string, caption: string): Promise<number[]> => {
    for (;;) {
      const have = known(botKey);
      if (have) return post(botKey, chatId, caption, have);
      const busy = first.get(botKey);
      if (!busy) break;
      await busy.catch(() => undefined);
    }
    const job = post(botKey, chatId, caption, null).finally(() => first.delete(botKey));
    first.set(botKey, job);
    return job;
  };
}
