/** In-memory bot storage + fake CRM for tests (same contracts as bot/repo.ts and bot/crm.ts). */
import { DEFAULT_STYLES } from "../../bot/config";
import type { ConnectInput, ConnectResult, Crm } from "../../bot/crm";
import type { Awaiting, ChatRow, OwnerDraft, Repo, SendClaim } from "../../bot/repo";

export function memoryRepo() {
  const chats = new Map<string, ChatRow>();
  const sends = new Map<string, { chatId: string; status: "sending" | "sent"; messageId: number; at: number }>();
  const seen = new Set<number>();
  const cfg: { styles: string[] | null; draft: OwnerDraft | null; awaiting: Awaiting | null } = { styles: null, draft: null, awaiting: null };
  const clone = <T>(v: T): T => (v === null ? v : JSON.parse(JSON.stringify(v)));
  let t = 0;
  const repo: Repo = {
    chats: {
      async list(kind) {
        return [...chats.values()].filter((c) => c.kind === kind).sort((a, b) => +a.addedAt - +b.addedAt).map((c) => ({ ...c }));
      },
      async get(id) {
        const c = chats.get(id);
        return c ? { ...c } : null;
      },
      async put(row) {
        const old = chats.get(row.chatId);
        const c: ChatRow = old
          ? { ...old, title: row.title, kind: row.kind }
          : { chatId: row.chatId, title: row.title, kind: row.kind, style: null, addedBy: row.addedBy ?? null, addedAt: new Date(Date.now() + t++) };
        chats.set(row.chatId, c);
        return { ...c };
      },
      async setTitle(id, title) {
        const c = chats.get(id);
        if (c) c.title = title;
      },
      async setStyle(id, style) {
        const c = chats.get(id);
        if (c) c.style = style;
      },
      async remove(id) {
        const c = chats.get(id) ?? null;
        chats.delete(id);
        return c;
      },
      async move(o, n) {
        const c = chats.get(o);
        if (!c) return;
        chats.delete(o);
        if (!chats.has(n)) chats.set(n, { ...c, chatId: n });
      },
      async takeExpiredPending(before) {
        const c = [...chats.values()].filter((x) => x.kind === "pending" && x.addedAt < before).sort((a, b) => +a.addedAt - +b.addedAt)[0];
        if (!c) return null;
        chats.delete(c.chatId);
        return c;
      },
    },
    config: {
      async styles() {
        return cfg.styles?.length ? [...cfg.styles] : [...DEFAULT_STYLES];
      },
      async setStyles(s) {
        cfg.styles = [...s];
      },
      async draft() {
        return clone(cfg.draft);
      },
      async setDraft(d) {
        cfg.draft = clone(d);
      },
      async takeDraft() {
        const d = cfg.draft;
        cfg.draft = null;
        return d;
      },
      async takeAwaiting() {
        const a = cfg.awaiting;
        cfg.awaiting = null;
        return a;
      },
      async setAwaiting(a) {
        cfg.awaiting = a;
      },
    },
    sends: {
      async claim(rid, chatId, staleMs): Promise<SendClaim> {
        const s = sends.get(rid);
        if (!s) {
          sends.set(rid, { chatId, status: "sending", messageId: 0, at: Date.now() });
          return { state: "claimed" };
        }
        if (s.chatId !== chatId) return { state: "reused" };
        if (s.status === "sent") return { state: "sent", messageId: s.messageId };
        if (Date.now() - s.at > staleMs) {
          s.at = Date.now();
          return { state: "claimed" };
        }
        return { state: "busy" };
      },
      async done(rid, chatId, messageId) {
        sends.set(rid, { chatId, status: "sent", messageId, at: Date.now() });
      },
      async release(rid) {
        if (sends.get(rid)?.status === "sending") sends.delete(rid);
      },
    },
    updates: {
      async firstSeen(id) {
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      },
    },
  };
  return { repo, chats, sends, cfg };
}

export function fakeCrm(linked: string[] = []) {
  const set = new Set(linked);
  const events: [string, unknown][] = [];
  let answer: (i: ConnectInput) => ConnectResult = () => ({ ok: true, partnerName: "Aman", message: "ok" });
  const c: Crm = {
    async isLinked(id) {
      return set.has(id);
    },
    async connect(i) {
      events.push(["connect", i]);
      const r = answer(i);
      if (r.ok) set.add(i.chatId);
      return r;
    },
    async removed(id, reason) {
      events.push(["removed", { id, reason }]);
      set.delete(id);
    },
    async migrated(o, n) {
      events.push(["migrated", { o, n }]);
      if (set.delete(o)) set.add(n);
    },
    async updated(id, info) {
      events.push(["updated", { id, ...info }]);
    },
  };
  return { crm: c, linked: set, events, onConnect: (f: typeof answer) => (answer = f) };
}

/** Fake Telegram + Gemini. `calls` records every Bot API call. */
export function fakeTelegram(opts: { gemini?: () => unknown; member?: (body: Record<string, unknown>) => unknown; handle?: (m: string, b: Record<string, unknown>) => unknown } = {}) {
  const calls: { m: string; b: Record<string, unknown> }[] = [];
  let id = 100;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const b = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    const res = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "Content-Type": "application/json" } });
    if (url.includes("generativelanguage")) return res(opts.gemini ? opts.gemini() : { candidates: [{ content: { parts: [{ text: '["v1","v2","v3"]' }] } }] });
    const m = url.split("/").pop()!;
    calls.push({ m, b });
    const custom = opts.handle?.(m, b);
    if (custom) return res(custom, (custom as { error_code?: number }).error_code ?? 200);
    if (m === "getMe") return res({ ok: true, result: { id: 42, username: "FclBot" } });
    if (m === "getChatMember") return res({ ok: true, result: opts.member ? opts.member(b) : { status: "administrator" } });
    if (m === "sendMessage" || m === "editMessageText") return res({ ok: true, result: { message_id: id++, chat: { id: b.chat_id, type: "private" } } });
    return res({ ok: true, result: true });
  }) as typeof fetch;
  return calls;
}
