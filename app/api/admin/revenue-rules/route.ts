import { adminOr401 } from "@/lib/admin-auth";
import { fail, json, readJson } from "@/lib/http";
import { describeRules, getRevenueRules, saveRevenueRules, type RevenueRules } from "@/lib/revenue-rules";

export async function GET() {
  const a = await adminOr401();
  if (a instanceof Response) return a;
  const rules = await getRevenueRules();
  return json({ ok: true, rules, summary: describeRules(rules) });
}

export async function PUT(req: Request) {
  const a = await adminOr401();
  if (a instanceof Response) return a;
  try {
    const rules = await saveRevenueRules(((await readJson(req)) ?? {}) as Partial<RevenueRules>);
    return json({ ok: true, rules, summary: describeRules(rules) });
  } catch (e) {
    return fail(400, (e as Error).message || "Invalid rules");
  }
}
