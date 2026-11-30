import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bynixReferral } from "../lib/validation/partner-portal";

describe("Bynix referral code or link", () => {
  it("accepts a code, a link, or empty", () => {
    for (const v of ["ABC123", "aman_ref-01", "https://bynix.example/ref/ABC123", ""]) assert.equal(bynixReferral.safeParse(v).success, true, v);
  });
  it("rejects junk and unsafe links", () => {
    for (const v of ["has space", "javascript:alert(1)", "a", "<script>"]) assert.equal(bynixReferral.safeParse(v).success, false, v);
  });
});
