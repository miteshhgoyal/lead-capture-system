import { after } from "next/server";
import { scoped } from "@/lib/admin-route";
import { ownerFilter, ownerIdFor } from "@/lib/admin-scope";
import { parseRange } from "@/lib/app-time";
import { fail, json, readJson } from "@/lib/http";
import { groupName, readFilters, selectScope } from "@/lib/insights";
import { MessageBody, onlyInDev } from "@/lib/messaging-view";
import { MESSAGE_STATUSES, MessageRecipient, TelegramMessage } from "@/lib/models/Messaging";
import { hit } from "@/lib/rate-limit";
import { tableResponse } from "@/lib/tables";
import { createMessage, runDueMessages } from "@/lib/telegram/messages";

export const maxDuration = 300;

/** Message history and calendar: a sub-admin sees their own messages and those of sub-admins below them. */
export const GET = scoped(async ({ sp, scope }) => {
  const { range, preset } = parseRange(sp);
  const f = readFilters(sp);
  const status = sp.get("status") ?? "";
  const filter: Record<string, unknown>[] = [ownerFilter(scope), // Preset ranges end today, so what is still to come is listed too.
    preset === "custom" ? { scheduledAt: { $gte: range.start, $lt: range.end } } : { $or: [{ scheduledAt: { $gte: range.start, $lt: range.end } }, { status: "scheduled" }] }];
  if ((MESSAGE_STATUSES as readonly string[]).includes(status)) filter.push({ status });
  if (f.subadmin || f.partner || f.channel || f.source) {
    const sel = await selectScope(scope, f, { inactiveChannels: true });
    const keys = [...new Set([...sel.partners.map((p) => p.ownerKey), ...(f.subadmin && scope.team.some((m) => m.id === f.subadmin) ? [f.subadmin] : [])])];
    const pids = sel.partners.map((p) => p._id);
    const reached = await MessageRecipient.distinct("messageId", f.channel ? { channelId: { $in: sel.channels.map((c) => c._id) } } : { partnerId: { $in: pids } });
    // Scheduled messages have no recipients yet: match them by their audience.
    filter.push({ $or: [{ _id: { $in: reached } }, ...(f.channel ? [] : [{ prepared: false, "audience.groups": { $in: keys }, ...(f.partner ? { $or: [{ "audience.partnerIds": { $size: 0 } }, { "audience.partnerIds": { $in: pids.map(String) } }] } : {}) }])] });
  }
  const list = await TelegramMessage.find({ $and: filter } as never).sort({ scheduledAt: -1 }).limit(5000).lean();
  const rows = list.map((m) => ({
    id: String(m._id), text: m.text || `(${m.media?.length ?? 0} file${m.media?.length === 1 ? "" : "s"})`, files: m.media?.length ?? 0, status: m.status, scheduledAt: m.scheduledAt.toISOString(), finishedAt: m.finishedAt?.toISOString() ?? null, createdBy: m.createdBy, from: m.ownerAdminId ? groupName(scope, String(m.ownerAdminId)) : "Admin",
    audience: m.audience.groups.map((g) => groupName(scope, g)).filter(Boolean).join(", "), users: m.audience.users, channels: m.audience.channels, ...m.counts, error: m.error ?? null,
  }));
  return tableResponse(rows, sp, {
    search: (r) => [r.text, r.createdBy, r.from, r.audience],
    defaultSort: "scheduledAt",
    sort: { scheduledAt: (r) => r.scheduledAt, status: (r) => r.status, total: (r) => r.total, sent: (r) => r.sent, failed: (r) => r.failed },
    csv: { name: `messages_${range.from}_${range.to}`, columns: [["Time", (r) => r.scheduledAt], ["Status", (r) => r.status], ["From", (r) => r.from], ["Audience", (r) => r.audience], ["Message", (r) => r.text], ["Recipients", (r) => r.total], ["Sent", (r) => r.sent], ["Failed", (r) => r.failed], ["Blocked the bot", (r) => r.blocked], ["Not confirmed", (r) => r.unconfirmed]] },
  }, sp.get("view") === "calendar" ? { calendar: rows.map((r) => ({ id: r.id, text: r.text.slice(0, 120), status: r.status, scheduledAt: r.scheduledAt, total: r.total })) } : {});
});

export const POST = scoped(async ({ req, admin, scope }) => {
  const b = MessageBody.safeParse(await readJson(req));
  if (!b.success) return fail(400, b.error.issues[0]?.message ?? "Invalid message");
  if (!(await hit(`tgmsg_${admin.id}`, 60, 3600)).ok) return fail(429, "Too many messages in the last hour. Try again later.");
  const when = b.data.scheduledAt ? new Date(b.data.scheduledAt) : new Date();
  if (b.data.scheduledAt && when.getTime() < Date.now() - 60_000) return fail(400, "That time is in the past");
  if (when.getTime() > Date.now() + 366 * 86_400_000) return fail(400, "Schedule within the next year");
  const r = await createMessage(scope, { ownerAdminId: ownerIdFor(admin), email: admin.email }, { text: b.data.text, media: b.data.media, audience: b.data.audience, scheduledAt: when, requestId: b.data.requestId, expected: b.data.expected });
  if (!r.ok) return fail(r.status, r.error, { count: r.count });
  if (!b.data.scheduledAt) after(() => runDueMessages({ budgetMs: 280_000, ...onlyInDev(r.id) }).catch((e) => console.error("[messages]", e instanceof Error ? e.message : e)));
  return json({ ok: true, id: r.id, total: r.total });
});
