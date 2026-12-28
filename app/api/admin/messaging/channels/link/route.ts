import { randomBytes } from "node:crypto";
import { connectLink } from "@/bot";
import { scoped } from "@/lib/admin-route";
import { ownerIdFor } from "@/lib/admin-scope";
import { fail, json } from "@/lib/http";
import { ConnectLink } from "@/lib/models/ConnectLink";
import { hit } from "@/lib/rate-limit";

const NO_BOT = "The company bot is not set up yet. Please contact the admin.";

/** The caller's lasting connect link, if they made one. */
export const GET = scoped(async ({ admin }) => {
  const link = await ConnectLink.findOne({ ownerAdminId: ownerIdFor(admin) }).lean();
  if (!link) return json({ ok: true, url: null, people: 0 });
  const url = await connectLink(link.code).catch(() => null);
  return url ? json({ ok: true, url, people: link.users.length }) : fail(503, NO_BOT);
});

/** Makes the link, or replaces it: the old one and everyone who used it stop working. Connected channels stay. */
export const POST = scoped(async ({ admin }) => {
  if (!(await hit(`tg_connect_link_${admin.id}`, 20, 3600)).ok) return fail(429, "Too many attempts. Try again later.");
  const code = randomBytes(16).toString("base64url");
  let url: string;
  try {
    url = await connectLink(code);
  } catch {
    return fail(503, NO_BOT);
  }
  await ConnectLink.init();
  await ConnectLink.updateOne({ ownerAdminId: ownerIdFor(admin) }, { $set: { code, users: [] } }, { upsert: true });
  return json({ ok: true, url, people: 0 });
});
