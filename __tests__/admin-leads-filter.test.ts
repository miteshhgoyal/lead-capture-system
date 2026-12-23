import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAdminLeadFilter } from "../lib/admin-leads";

const build = (qs: string) => buildAdminLeadFilter(new URLSearchParams(qs));

test("age filter supports from, up to, and an inclusive range", () => {
  assert.deepEqual(build("minAge=25"), { age: { $gte: 25 } });
  assert.deepEqual(build("maxAge=30"), { age: { $lte: 30 } });
  assert.deepEqual(build("minAge=25&maxAge=30"), { age: { $gte: 25, $lte: 30 } });
});

test("age filter clamps to 18-80 and ignores junk", () => {
  assert.deepEqual(build("minAge=5&maxAge=200"), { age: { $gte: 18, $lte: 80 } });
  assert.deepEqual(build("minAge=abc&maxAge=-4"), {});
});

test("exact filters apply, and 'all' means unfiltered", () => {
  assert.deepEqual(build("country=Nepal&profession=Student&device=mobile&status=all"), {
    country: "Nepal",
    profession: "Student",
    device: "mobile",
  });
});

test("duplicate filter", () => {
  assert.deepEqual(build("duplicate=yes"), { isDuplicate: true });
  assert.deepEqual(build("duplicate=no"), { isDuplicate: { $ne: true } });
});

test("search text is escaped so a +91 number is a valid pattern", () => {
  const { $or } = build("q=%2B91951") as { $or: { phone?: { $regex: string } }[] };
  assert.ok(new RegExp($or[1].phone!.$regex).test("+919518185578"));
});
