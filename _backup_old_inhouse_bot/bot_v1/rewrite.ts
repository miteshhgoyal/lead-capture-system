/** Gemini rewrites (bot.py: build_variants). One call → one rewrite per chat, each in its own style. */
import { DEFAULT_STYLES, SYSTEM_PROMPT, geminiKey, rewriteModel } from "./config";
import type { BotData } from "./store";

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
  const parts = body?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
}

/**
 * Returns [{chat_id: text}, failed]. Groups with their own style use it; the others get random styles
 * from the pool. On failure every chat gets the original text and `failed` is true.
 */
export async function buildVariants(
  text: string,
  data: Pick<BotData, "styles" | "group_styles">,
  chatIds: string[]
): Promise<[Record<string, string>, boolean]> {
  const n = chatIds.length;
  const pool = shuffle(data.styles.length ? [...data.styles] : [...DEFAULT_STYLES]);
  const styles: string[] = [];
  let k = 0;
  for (const cid of chatIds) {
    let s = data.group_styles[cid];
    if (!s) {
      s = pool[k % pool.length];
      k++;
    }
    styles.push(s);
  }
  const numbered = styles.map((s, i) => `${i + 1}. ${s}`).join("\n");
  const prompt =
    `Original message:\n${text}\n\n` +
    `Write ${n} rewrites, one per style below, in this order:\n${numbered}\n\n` +
    `Return a JSON array of exactly ${n} strings.`;
  const variants = Array<string>(n).fill(text);
  let ok = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const arr = JSON.parse(await generate(prompt)) as unknown;
      if (Array.isArray(arr)) {
        arr.slice(0, n).forEach((v, i) => {
          if (typeof v === "string" && v.trim()) variants[i] = v.trim();
        });
        ok = true;
        break;
      }
    } catch (e) {
      console.error(`[bot] rewrite attempt ${attempt + 1} failed:`, e instanceof Error ? e.message : e);
      await sleep(3000 * (attempt + 1));
    }
  }
  return [Object.fromEntries(chatIds.map((c, i) => [c, variants[i]])), !ok];
}

/** Keeps the Gemini free tier happy when the CRM fans out many rewrites (bot.py: REWRITE_SEM = 2). */
const MAX_PARALLEL = 2;
let active = 0;
const waiters: (() => void)[] = [];
export async function withRewriteSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active < MAX_PARALLEL) active++;
  else await new Promise<void>((r) => waiters.push(r)); // the slot is handed over by the finishing call
  try {
    return await fn();
  } finally {
    const next = waiters.shift();
    if (next) next();
    else active--;
  }
}
