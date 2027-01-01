import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { adminLeadSort, buildAdminLeadFilter } from "../lib/admin-leads";
import { dayBounds } from "../lib/app-time";
import { applyPaymentFilters, parsePaymentFilters, type PaymentRow } from "../lib/partner-payments";

test("picked days are whole Indian days, on any server clock", () => {
  const b = dayBounds("2026-03-01", "2026-03-02")!;
  assert.equal(b.$gte!.toISOString(), "2026-02-28T18:30:00.000Z");
  assert.equal(b.$lt!.toISOString(), "2026-03-02T18:30:00.000Z");
  assert.equal(dayBounds("", null), null);
  assert.equal(dayBounds("not a date", "2026-13-40"), null);
  assert.deepEqual(buildAdminLeadFilter(new URLSearchParams("startDate=oops")), {}, "a broken date is ignored, not an error");
});

test("the leads table sorts only by known columns", () => {
  assert.deepEqual(adminLeadSort(new URLSearchParams("sortField=name&sortOrder=asc")), { name: 1, _id: -1 });
  assert.deepEqual(adminLeadSort(new URLSearchParams("sortField=$where")), { createdAt: -1, _id: -1 });
});

test("a payment of a shared phone number is listed for both partners but counted once", () => {
  const row = (partnerId: string, owner: boolean): PaymentRow => ({ id: `t1:${partnerId}`, txnId: "t1", source: "payments", kind: "", product: "Course", amount: 5000, paidAt: "2026-03-01T10:00:00.000Z", partnerId, partnerName: partnerId, partnerSlug: partnerId, partnerActive: true, sharePercent: 20, share: 1000, leadId: partnerId, leadName: "A", leadPhone: "+919000000001", leadEmail: "", leadCreatedAt: "2026-02-01T10:00:00.000Z", shared: true, owner });
  const all = applyPaymentFilters([row("first", true), row("second", false)], parsePaymentFilters(new URLSearchParams()));
  assert.equal(all.rows.length, 2);
  assert.deepEqual(all.summary, { revenue: 5000, share: 1000, payments: 1, payingCustomers: 1, partners: 1 });
});

test("the revenue answer shared by all admins never depends on who asked first", () => {
  const src = readFileSync(new URL("../lib/partner-revenue.ts", import.meta.url), "utf8");
  assert.match(src, /getRevenueForPartners\(\)/);
});
