import { after } from "next/server";
import { isId, scoped, type ScopedCtx } from "@/lib/admin-route";
import { ownerFilter } from "@/lib/admin-scope";
import { fail, json, readJson } from "@/lib/http";
import { MediaFile } from "@/lib/models/MediaFile";
import { MessageRecipient, RECIPIENT_STATUSES, TelegramMessage } from "@/lib/models/Messaging";
import { csvResponse, pageParams } from "@/lib/tables";
import { cancelMessage, retryFailed, runDueMessages } from "@/lib/telegram/messages";
import { onlyInDev } from "@/lib/messaging-view";

export const maxDuration = 300;
type Ctx = ScopedCtx<{ id: string }>;
const find = ({ params, scope }: Ctx) => (isId(params.id) ? TelegramMessage.findOne({ $and: [{ _id: params.id }, ownerFilter(scope)] } as never).lean() : null);

export const GET = scoped<{ id: string }>(async (c) => {
  const m = await find(c);
  if (!m) return fail(404, "Message not found");
  const status = c.sp.get("status") ?? "";
  const q = (c.sp.get("q") ?? "").trim().slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = { messageId: m._id, ...((RECIPIENT_STATUSES as readonly string[]).includes(status) ? { status } : {}), ...(q ? { name: { $regex: q, $options: "i" } } : {}) } as never;
  const { page, pageSize } = pageParams(c.sp);
  const csv = c.sp.get("format") === "csv";
  const [rows, total] = await Promise.all([MessageRecipient.find(filter).sort({ _id: 1 }).skip(csv ? 0 : (page - 1) * pageSize).limit(csv ? 50_000 : pageSize).lean(), MessageRecipient.countDocuments(filter)]);
  const files = c.sp.get("format") === "csv" ? [] : await MediaFile.find({ _id: { $in: m.media ?? [] } }).select("kind").lean();
  const list = rows.map((r) => ({ id: String(r._id), name: r.name || "(no name)", kind: r.kind, status: r.status, error: r.error ?? null, sentAt: r.sentAt?.toISOString() ?? null }));
  if (csv) return csvResponse("recipients", [["Name", (r) => r.name], ["Type", (r) => r.kind], ["Status", (r) => r.status], ["Sent", (r) => r.sentAt], ["Problem", (r) => r.error]], list);
  return json({ ok: true, message: { id: String(m._id), text: m.text, media: files.map((f) => ({ id: String(f._id), kind: f.kind })), status: m.status, scheduledAt: m.scheduledAt.toISOString(), error: m.error ?? null, createdBy: m.createdBy, ...m.counts }, rows: list, total, page, pageSize });
});

export const POST = scoped<{ id: string }>(async (c) => {
  const m = await find(c);
  if (!m) return fail(404, "Message not found");
  const action = ((await readJson(c.req)) as { action?: string } | null)?.action;
  if (action === "cancel") return (await cancelMessage(c.params.id)) ? json({ ok: true }) : fail(409, "This message has already finished.");
  if (action === "retry") {
    const n = await retryFailed(c.params.id);
    if (!n) return fail(409, "There is nothing to try again.");
    after(() => runDueMessages({ budgetMs: 280_000, ...onlyInDev(c.params.id) }).catch(() => undefined));
    return json({ ok: true, retried: n });
  }
  return fail(400, "Unknown action");
});
