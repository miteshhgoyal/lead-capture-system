/**
 * One-time move of the old bot.fcl.com state (data.json) into the site's bot collections:
 *   owner groups + their styles → bot_chats (kind owner), pending groups → bot_chats (kind pending),
 *   style pool → bot_config, send history → bot_sends (so a retried CRM send can never post twice).
 * CRM-linked groups are already TelegramGroup records in the CRM; nothing to import for them.
 *
 *   pnpm bot:import ../bot.fcl.com/data.json
 */
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { dbConnect } from "../lib/db";

type Data = {
  groups?: Record<string, string>;
  styles?: string[];
  group_styles?: Record<string, string>;
  pending?: Record<string, { title?: string; added_at?: number; by?: number | null }>;
  sent?: Record<string, { chat_id: string; message_id: number; ts: number }>;
};

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Usage: pnpm bot:import <path to data.json>");
  const d = JSON.parse(readFileSync(file, "utf8")) as Data;
  const db = (await dbConnect()).connection.db!;
  const chats = db.collection<{ _id: string }>("bot_chats");
  const sends = db.collection<{ _id: string }>("bot_sends");

  let owner = 0;
  for (const [id, title] of Object.entries(d.groups ?? {})) {
    await chats.updateOne(
      { _id: id },
      { $set: { title, kind: "owner", style: d.group_styles?.[id] ?? null }, $setOnInsert: { addedAt: new Date(), addedBy: null } },
      { upsert: true }
    );
    owner++;
  }
  let pending = 0;
  for (const [id, p] of Object.entries(d.pending ?? {})) {
    await chats.updateOne(
      { _id: id },
      { $setOnInsert: { title: p.title ?? id, kind: "pending", style: null, addedBy: p.by ?? null, addedAt: new Date((p.added_at ?? Date.now() / 1000) * 1000) } },
      { upsert: true }
    );
    pending++;
  }
  if (d.styles?.length) await db.collection<{ _id: string }>("bot_config").updateOne({ _id: "main" }, { $set: { styles: d.styles } }, { upsert: true });
  let sent = 0;
  for (const [rid, s] of Object.entries(d.sent ?? {})) {
    await sends.updateOne(
      { _id: rid },
      { $setOnInsert: { chatId: String(s.chat_id), status: "sent", messageId: s.message_id, at: new Date(s.ts * 1000) } },
      { upsert: true }
    );
    sent++;
  }
  console.log(`Imported ${owner} owner groups, ${pending} pending groups, ${d.styles?.length ?? 0} styles, ${sent} sent records.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
