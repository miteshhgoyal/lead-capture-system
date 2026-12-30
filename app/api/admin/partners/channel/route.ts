import { z } from "zod";
import { scoped } from "@/lib/admin-route";
import { fail, json, readJson } from "@/lib/http";
import { hit } from "@/lib/rate-limit";
import { createSignupChannel } from "@/lib/signup-channel";
import { explain } from "@/lib/telegram/channel-gateway";

const Body = z.object({
  token: z.string().uuid(),
  name: z.string().trim().min(2, "Enter the partner's name first").max(100),
  email: z.string().trim().max(200).default(""),
});

/** Admin and sub-admins: a channel on our Telegram account, bot added, for the partner being created. */
export const POST = scoped(async ({ req, admin }) => {
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid details");
  if (!(await hit(`staff_channel_${admin.id}`, 40, 86_400)).ok) return fail(429, "No more instant channels today. Paste a channel link instead.");
  try {
    return json({ ok: true, ...(await createSignupChannel(parsed.data)) });
  } catch (e) {
    console.error("[admin/partners/channel]", explain(e), e instanceof Error ? e.message : "");
    // Staff can act on the real reason.
    return fail(502, explain(e));
  }
});
