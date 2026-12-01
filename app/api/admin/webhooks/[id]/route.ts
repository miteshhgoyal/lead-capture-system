import { randomBytes } from "node:crypto";
import { isValidObjectId } from "mongoose";
import { dbConnect } from "@/lib/db";
import { adminOr401 } from "@/lib/admin-auth";
import { json, fail, readJson } from "@/lib/http";
import { LeadWebhook } from "@/lib/models/LeadWebhook";

export async function PATCH(req: Request, props: { params: Promise<{ id: string }> }) {
  const a = await adminOr401();
  if (a instanceof Response) return a;
  const { id } = await props.params;
  if (!isValidObjectId(id)) return fail(400, "Invalid ID");
  const b = ((await readJson(req)) ?? {}) as { tag?: string; partnerId?: string | null; isActive?: boolean; rotateSecret?: boolean };
  await dbConnect();
  const hook = await LeadWebhook.findById(id);
  if (!hook) return fail(404, "Not found");
  if (b.tag !== undefined) {
    const t = String(b.tag).trim().slice(0, 100);
    if (!t) return fail(400, "Name / tag is required");
    hook.tag = t;
  }
  if (b.partnerId !== undefined) hook.set("partnerId", b.partnerId || null);
  if (typeof b.isActive === "boolean") hook.isActive = b.isActive;
  if (b.rotateSecret) hook.secret = "whsec_" + randomBytes(24).toString("hex");
  await hook.save();
  return json({ ok: true });
}

export async function DELETE(_req: Request, props: { params: Promise<{ id: string }> }) {
  const a = await adminOr401();
  if (a instanceof Response) return a;
  const { id } = await props.params;
  if (!isValidObjectId(id)) return fail(400, "Invalid ID");
  await dbConnect();
  await LeadWebhook.findByIdAndDelete(id);
  return json({ ok: true });
}
