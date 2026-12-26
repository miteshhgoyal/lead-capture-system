import { fail, json, readJson } from "@/lib/http";
import { requireIbIntegrationAuth } from "@/lib/ib-auth";
import { getOnboardingJob, runOnboarding } from "@/lib/ib-onboarding";

// Creating a channel and inviting its owner is several Telegram calls.
export const maxDuration = 60;

/** Sets up a converted lead. Safe to repeat: only the steps that are not done yet run. */
export async function POST(req: Request) {
  const denied = requireIbIntegrationAuth(req);
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return fail(400, "Invalid JSON body");

  try {
    const res = await runOnboarding(body);
    return res.ok ? json({ ok: true, onboarding: res.onboarding }) : fail(res.status, res.error);
  } catch (err) {
    console.error("[integrations/ib/onboarding POST]", err instanceof Error ? err.message : "error");
    return fail(500, "The lead could not be set up. Please retry.");
  }
}

/** Current state of one lead; `check=1` also looks whether they have joined the channel. */
export async function GET(req: Request) {
  const denied = requireIbIntegrationAuth(req);
  if (denied) return denied;

  const url = new URL(req.url);
  const externalRef = url.searchParams.get("externalRef")?.trim();
  if (!externalRef) return fail(400, "externalRef is required");

  try {
    return json({ ok: true, onboarding: await getOnboardingJob(externalRef, url.searchParams.get("check") === "1") });
  } catch (err) {
    console.error("[integrations/ib/onboarding GET]", err instanceof Error ? err.message : "error");
    return fail(500, "Could not read the setup state.");
  }
}
