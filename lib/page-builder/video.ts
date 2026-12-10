export type VideoEmbedInfo =
  | { kind: "youtube"; embedUrl: string; posterUrl: string; sourceUrl: string }
  | { kind: "vimeo"; embedUrl: string; sourceUrl: string }
  | { kind: "cloudinary"; videoUrl: string; sourceUrl: string };

/**
 * Validates and parses partner-supplied intro video URLs.
 * Allows ONLY https YouTube, Vimeo, or Cloudinary URLs.
 */
export function parseIntroVideoUrl(raw?: string | null): VideoEmbedInfo | null {
  const val = (raw ?? "").trim();
  if (!val) return null;
  let u: URL;
  try {
    u = new URL(val);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();

  // YouTube
  if (host === "youtu.be" || host === "www.youtu.be") {
    const id = u.pathname.replace(/^\/+/, "").split("/")[0];
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        posterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        sourceUrl: val,
      };
    }
    return null;
  }
  if (host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com") {
    let id = u.searchParams.get("v") || "";
    if (!id && u.pathname.startsWith("/shorts/")) id = u.pathname.split("/")[2] || "";
    if (!id && u.pathname.startsWith("/embed/")) id = u.pathname.split("/")[2] || "";
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        posterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        sourceUrl: val,
      };
    }
    return null;
  }

  // Vimeo
  if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/\/(?:video\/)?(\d{5,15})/);
    if (m) {
      return {
        kind: "vimeo",
        embedUrl: `https://player.vimeo.com/video/${m[1]}`,
        sourceUrl: val,
      };
    }
    return null;
  }

  // Cloudinary
  if (host === "res.cloudinary.com" && /\.(mp4|webm|mov)(\?|$)/i.test(u.pathname)) {
    return {
      kind: "cloudinary",
      videoUrl: val,
      sourceUrl: val,
    };
  }

  return null;
}

export function isValidIntroVideoUrl(raw?: string | null): boolean {
  const val = (raw ?? "").trim();
  if (!val) return true;
  return parseIntroVideoUrl(val) !== null;
}
