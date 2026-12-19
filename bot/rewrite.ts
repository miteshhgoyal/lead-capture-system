/** Gemini rewrites: one call → one rewrite per chat, each in its own style (bot.py: build_variants). */
import { DEFAULT_STYLES, SYSTEM_PROMPT, geminiKey, rewriteModel } from "./config";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function generate(prompt: string): Promise<string> {
  const key = geminiKey();
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(rewriteModel())}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 1.0, responseMimeType: "application/json" },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });
  const body = (await res.json().catch(() => null)) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    error?: { message?: string };
  } | null;
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${body?.error?.message ?? "error"}`);
  return (body?.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
}

/**
 * Returns { variants: {chatId: text}, failed }. Chats with their own style use it; the others get random
 * styles from the pool. On failure every chat gets the original text and `failed` is true.
 */
export async function buildVariants(
  text: string,
  pool: string[],
  chats: { chatId: string; style?: string | null }[]
): Promise<{ variants: Record<string, string>; failed: boolean }> {
  const n = chats.length;
  const shuffled = shuffle(pool.length ? [...pool] : [...DEFAULT_STYLES]);
  let k = 0;
  const styles = chats.map((c) => c.style || shuffled[k++ % shuffled.length]);
  const prompt =
    `Original message:\n${text}\n\n` +
    `Write ${n} rewrites, one per style below, in this order:\n${styles.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n` +
    `Return a JSON array of exactly ${n} strings.`;
  const out = Array<string>(n).fill(text);
  let ok = false;
  for (let attempt = 0; attempt < 3 && !ok; attempt++) {
    try {
      const arr = JSON.parse(await generate(prompt)) as unknown;
      if (Array.isArray(arr)) {
        arr.slice(0, n).forEach((v, i) => {
          if (typeof v === "string" && v.trim()) out[i] = v.trim();
        });
        ok = true;
      }
    } catch (e) {
      console.error(`[bot] rewrite attempt ${attempt + 1} failed:`, e instanceof Error ? e.message : e);
    }
    if (!ok && attempt < 2) await sleep(3000 * (attempt + 1));
  }
  return { variants: Object.fromEntries(chats.map((c, i) => [c.chatId, out[i]])), failed: !ok };
}

/** At most 2 rewrites at a time for CRM fan-outs (Gemini free tier). Shared across module copies. */
const MAX_PARALLEL = 2;
const sem = ((globalThis as unknown as { __fclBotSem?: { active: number; waiters: (() => void)[] } }).__fclBotSem ??= { active: 0, waiters: [] });
export async function withRewriteSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (sem.active < MAX_PARALLEL) sem.active++;
  else await new Promise<void>((r) => sem.waiters.push(r)); // the finishing call hands its slot over
  try {
    return await fn();
  } finally {
    const next = sem.waiters.shift();
    if (next) next();
    else sem.active--;
  }
}
