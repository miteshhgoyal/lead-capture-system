/**
 * Bot state (what bot.py kept in data.json), now one document in MongoDB: `telegram_bot_state/_id:"main"`.
 *
 * Like bot.py there is ONE shared in-memory copy per process, written back after every change, so a handler
 * that holds `data` across an await never overwrites changes made meanwhile (for example by a CRM send).
 * The copy lives on globalThis because Next.js can load this module more than once (instrumentation,
 * route handlers, hot reload) inside the same Node process.
 * The bot is meant to run in ONE Node process (one `next start`), like the single bot.py process before.
 */
import { dbConnect } from "@/lib/db";
import { DEFAULT_STYLES } from "./config";

export interface PendingGroup {
  title: string;
  added_at: number; // unix seconds
  by: number | null;
}
export interface SentRecord {
  chat_id: string;
  message_id: number;
  ts: number;
}
export interface BotData {
  /** owner's own groups: {chat_id: title} */
  groups: Record<string, string>;
  /** style pool for the owner menu */
  styles: string[];
  /** {chat_id: style text} (owner groups) */
  group_styles: Record<string, string>;
  /** groups linked through the CRM: {chat_id: title} */
  crm_groups: Record<string, string>;
  /** stranger-added groups waiting to be linked */
  pending: Record<string, PendingGroup>;
  /** idempotency for send: {request_id: {chat_id, message_id, ts}} */
  sent: Record<string, SentRecord>;
}

export interface Draft {
  text: string;
  selected: Set<string>;
  rewrite: boolean;
  variants: Record<string, string> | null;
  failed?: boolean;
}

interface Runtime {
  state: BotData | null;
  loading: Promise<BotData> | null;
  saving: Promise<void>;
  /** request_ids currently being sent */
  inflight: Set<string>;
  /** owner menu: the message being broadcast (bot.py: context.bot_data["draft"]) */
  draft: Draft | null;
  /** owner menu: waiting for the owner's next message (bot.py: context.user_data["await"]) */
  awaiting: ["style" | "custom", string] | null;
  me: { id: number; username: string } | null;
  pollingStarted: boolean;
  stopRequested: boolean;
  sweeper: ReturnType<typeof setInterval> | null;
  /** tests: keep the state in memory only */
  memoryOnly: boolean;
}

const g = globalThis as unknown as { __fclTelegramBot?: Runtime };
export const rt = (): Runtime =>
  (g.__fclTelegramBot ??= {
    state: null,
    loading: null,
    saving: Promise.resolve(),
    inflight: new Set(),
    draft: null,
    awaiting: null,
    me: null,
    pollingStarted: false,
    stopRequested: false,
    sweeper: null,
    memoryOnly: false,
  });

const COLLECTION = "telegram_bot_state";
const DOC_ID = "main";

async function collection() {
  const m = await dbConnect();
  const db = m.connection.db;
  if (!db) throw new Error("MongoDB is not connected");
  return db.collection<{ _id: string } & Partial<BotData>>(COLLECTION);
}

export function normalize(raw: Partial<BotData> | null | undefined): BotData {
  const d = (raw ?? {}) as Partial<BotData>;
  return {
    groups: { ...(d.groups ?? {}) },
    styles: Array.isArray(d.styles) && d.styles.length ? [...d.styles] : [...DEFAULT_STYLES],
    group_styles: { ...(d.group_styles ?? {}) },
    crm_groups: { ...(d.crm_groups ?? {}) },
    pending: { ...(d.pending ?? {}) },
    sent: { ...(d.sent ?? {}) },
  };
}

export async function load(): Promise<BotData> {
  const r = rt();
  if (r.state) return r.state;
  r.loading ??= (async () => {
    try {
      const doc = await (await collection()).findOne({ _id: DOC_ID });
      const { _id, ...rest } = doc ?? { _id: DOC_ID };
      void _id;
      r.state = normalize(rest);
      return r.state;
    } finally {
      r.loading = null;
    }
  })();
  return r.loading;
}

/** Writes the whole state. Writes are queued so they land in order; the snapshot is taken now. */
export function save(data: BotData): Promise<void> {
  const r = rt();
  if (r.memoryOnly) return Promise.resolve();
  const snapshot = JSON.parse(JSON.stringify(data)) as BotData;
  r.saving = r.saving
    .catch(() => undefined)
    .then(async () => {
      await (await collection()).replaceOne({ _id: DOC_ID }, snapshot, { upsert: true });
    })
    .catch((e) => {
      console.error("[bot] could not save state:", e instanceof Error ? e.message : e);
    });
  return r.saving;
}

/** Replaces the whole stored state (used by the data.json import script). */
export async function replaceState(data: Partial<BotData>): Promise<BotData> {
  const d = normalize(data);
  rt().state = d;
  await save(d);
  return d;
}

/** Tests only: use an in-memory state and never touch MongoDB. */
export function setStateForTests(data: Partial<BotData> | null): void {
  const r = rt();
  r.state = data ? normalize(data) : null;
  r.memoryOnly = !!data;
  r.saving = Promise.resolve();
}
