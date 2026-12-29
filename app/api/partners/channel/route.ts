import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { clientIp, hit } from "@/lib/rate-limit";
import { createSignupChannel, hasSignupChannel } from "@/lib/signup-channel";
import { explain } from "@/lib/telegram/channel-gateway";
import { emailSchema } from "@/lib/validation/contact";

const Body = z.object({
  token: z.string().uuid(),
  name: z.string().trim().min(2, "Enter your name first").max(100),
  email: emailSchema,
});
const DAY = 86_400;
const dailyCap = () => Number(process.env.TELEGRAM_SIGNUP_CHANNELS_PER_DAY) || 20;

/**
 * Public: makes a channel on our Telegram account for someone signing up. Every channel is real and Telegram
 * limits accounts, so it is capped per network, per email and per day.
 */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid details");
  const { token, name, email } = parsed.data;

  // A retry of the same channel (same token) is not a new one.
  if (await hasSignupChannel(token)) {
    if (!(await hit(`signup_channel_retry_${token}`, 5, DAY)).ok) return fail(429, "Too many tries. Paste your own channel link instead.");
  } else {
    for (const [key, limit] of [[`signup_channel_ip_${clientIp(req)}`, 3], [`signup_channel_email_${email}`, 2], ["signup_channel_all", dailyCap()]] as const) {
      if (!(await hit(key, limit, DAY)).ok) return fail(429, "No more instant channels today. Paste your own channel link instead.");
    }
  }

  try {
    return json({ ok: true, ...(await createSignupChannel({ token, name, email })) });
  } catch (e) {
    const reason = explain(e);
    console.error("[partners/channel]", reason, e instanceof Error ? e.message : "");
    // The visitor cannot fix our account, so only a wait time is passed on.
    const minutes = /wait (\d+) minute/i.exec(reason)?.[1];
    return fail(502, minutes
      ? `Telegram asks us to wait ${minutes} minute(s). Press the button again after that (it carries on with the same channel), or paste your own channel link.`
      : "We could not create the channel right now. Try again, or paste your own channel link.");
  }
}
