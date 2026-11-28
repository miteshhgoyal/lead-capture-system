import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkMobile } from "../lib/validation/contact";

describe("checkMobile matches the 50cr sign-in rule", () => {
  it("accepts real Indian mobiles and drops a leading 0", () => {
    assert.deepEqual(checkMobile("+91", "7889203083"), { ok: true, number: "7889203083" });
    assert.deepEqual(checkMobile("+91", "078892 03083"), { ok: true, number: "7889203083" });
  });
  it("rejects Indian numbers 50cr would refuse", () => {
    assert.equal(checkMobile("+91", "1234567890").ok, false);
    assert.equal(checkMobile("+91", "98765").ok, false);
    assert.equal(checkMobile("+91", "98765432101").ok, false);
  });
  it("accepts other countries by length", () => {
    assert.equal(checkMobile("+971", "501234567").ok, true);
    assert.equal(checkMobile("+44", "07911123456").ok, true);
    assert.equal(checkMobile("+1", "123").ok, false);
    assert.equal(checkMobile("", "9876543210").ok, false);
  });
});
