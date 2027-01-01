type W = Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void; dataLayer?: unknown[] };

/** Sends a page event to whichever analytics tag is on the page. Without one it does nothing. */
export function track(event: string, params: Record<string, string | number> = {}) {
  const w = window as W;
  if (w.gtag) w.gtag("event", event, params);
  else w.dataLayer?.push({ event, ...params });
  w.fbq?.("trackCustom", event, params);
}
