/** "+919876543210" -> "+91 ••••••3210" */
export function maskPhone(phone: string): string {
  const d = String(phone ?? "").replace(/\D/g, "");
  if (d.length < 4) return "••••";
  const cc = d.length > 10 ? `+${d.slice(0, d.length - 10)} ` : "";
  return `${cc}••••••${d.slice(-4)}`;
}

/** "amitkumar@gmail.com" -> "am•••••@gmail.com" */
export function maskEmail(email: string): string {
  const e = String(email ?? "").trim();
  const at = e.indexOf("@");
  if (at < 1) return e ? "•••" : "–";
  return `${e.slice(0, Math.min(2, at))}•••••${e.slice(at)}`;
}
