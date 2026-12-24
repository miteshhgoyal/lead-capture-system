/**
 * HTTP routes of the bot, served at freecourselink.com/bot/* (app/bot/[...path]/route.ts):
 *
 *   POST /bot/webhook   Telegram → updates (checked with the secret token header; answered at once, handled after)
 *   POST /bot/hook/<id> Telegram → updates of a sub-admin's own bot (its own secret token)
 *   GET  /bot/status    admin: bot, webhook and group counts
 *   POST /bot/setup     admin: (re)connect Telegram's webhook to this site
 *   GET|POST /bot/cron  Bearer CRON_SECRET: sweeper + webhook check
 *   GET  /bot/health    liveness
 */
import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { adminOr401 } from "@/lib/admin-auth";
import { fail, json, sameOrigin } from "@/lib/http";
import { botConfigured, cronSecret, webhookSecret } from "./config";
import { processUpdate } from "./dispatch";
import { botStatus, ensureWebhook, maybeSweep } from "./lifecycle";
import { sweep } from "./chats";
import { managedWebhook } from "@/lib/telegram/bots";
import type { TgUpdate } from "./telegram";

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

/** Runs work after the response is sent (falls back to fire-and-forget outside a request). */
function later(fn: () => Promise<unknown>): void {
  try {
    after(fn);
  } catch {
    void fn();
  }
}

async function webhook(req: Request): Promise<Response> {
  if (!botConfigured()) return fail(503, "bot_not_configured");
  if (!safeEqual(req.headers.get("x-telegram-bot-api-secret-token") ?? "", webhookSecret())) return fail(401, "unauthorized");
  let update: TgUpdate;
  try {
    update = (await req.json()) as TgUpdate;
  } catch {
    return fail(400, "bad_json");
  }
  if (!update || typeof update.update_id !== "number") return fail(400, "bad_update");
  // Answer Telegram right away (it retries slow answers); do the work after the response.
  later(() => processUpdate(update, { dedupe: true }));
  later(maybeSweep);
  return json({ ok: true });
}

async function cron(req: Request): Promise<Response> {
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!safeEqual(given, cronSecret())) return fail(401, "unauthorized");
  const [left, hook] = await Promise.all([sweep(), ensureWebhook(false)]);
  return json({ ok: true, left, webhook: hook });
}

export async function handleBotRoute(req: Request, path: string[]): Promise<Response> {
  if (req.method === "POST" && path.length === 2 && path[0] === "hook") return managedWebhook(req, path[1], later);
  const route = `${req.method} ${path.join("/")}`;
  switch (route) {
    case "POST webhook":
      return webhook(req);
    case "GET cron":
    case "POST cron":
      return cron(req);
    case "GET health":
      return json({ ok: true, configured: botConfigured() });
    case "GET status": {
      const admin = await adminOr401();
      if (admin instanceof Response) return admin;
      if (admin.role === "subadmin") return fail(403, "forbidden");
      return json({ ok: true, status: await botStatus() });
    }
    case "POST setup": {
      const admin = await adminOr401();
      if (admin instanceof Response) return admin;
      if (admin.role === "subadmin") return fail(403, "forbidden");
      if (!sameOrigin(req)) return fail(403, "bad_origin");
      const r = await ensureWebhook(true);
      return json({ ok: r.ok, result: r, status: await botStatus() }, r.ok ? 200 : 502);
    }
    default:
      return fail(404, "not_found");
  }
}
