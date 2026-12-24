/** Telegram's limits for bot uploads. Shared by the composer and the server. */
export const MEDIA_TYPES: Record<string, "photo" | "video" | "animation"> = { "image/jpeg": "photo", "image/png": "photo", "image/webp": "photo", "image/gif": "animation", "video/mp4": "video", "video/quicktime": "video" };
export const MAX_FILES = 10;
export const MAX_CAPTION = 1024;
export const PART_BYTES = 900_000;
const MB = 1024 * 1024;
export const MAX_TOTAL = 48 * MB;
export function mediaProblem(files: { type: string; size: number }[]): string | null {
  if (files.length > MAX_FILES) return `Attach up to ${MAX_FILES} files`;
  if (files.some((f) => !MEDIA_TYPES[f.type])) return "Use JPG, PNG, WebP, GIF, MP4 or MOV files";
  if (files.some((f) => f.size <= 0)) return "That file is empty";
  if (files.some((f) => MEDIA_TYPES[f.type] === "photo" && f.size > 10 * MB)) return "Photos can be up to 10 MB each";
  if (files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL) return "All files together can be up to 48 MB";
  if (files.length > 1 && files.some((f) => MEDIA_TYPES[f.type] === "animation")) return "A GIF has to be sent on its own";
  return null;
}
