import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { allocateSlug, normalizeTelegram, parseBulkPartners, parsePhone } from "../lib/partner-bulk";
import { subadminMayAccess } from "../lib/admin-token";
import { Partner } from "../lib/models/Partner";

describe("bulk partners", () => {
  it("reads a header in any order, quoted cells and a missing telegram", () => {
    const { rows, error } = parseBulkPartners('\uFEFFEmail,Full Name,Mobile No.,Telegram\r\nA@x.com,"Singh, Aman",98765 43210,@AmanSingh\r\nb@x.com,Riya,+971501234567,\r\n');
    assert.equal(error, null);
    assert.deepEqual(rows.map((r) => [r.name, r.email, r.phoneCountryCode, r.phoneNumber, r.telegramLink, r.error]), [
      ["Singh, Aman", "a@x.com", "+91", "9876543210", "https://t.me/amansingh", null],
      ["Riya", "b@x.com", "+971", "501234567", "", null],
    ]);
  });
  it("reads headerless rows, sheet tabs and three columns", () => {
    assert.equal(parseBulkPartners("Aman,a@x.com,9876543210").rows[0].error, null);
    assert.equal(parseBulkPartners("Aman\ta@x.com\t9876543210\tt.me/aman_fx").rows[0].telegramLink, "https://t.me/aman_fx");
  });
  it("flags bad rows without losing good ones", () => {
    const { rows } = parseBulkPartners("Aman,a@x.com,9876543210\nBob,,9876543210\nCy,a@x.com,9876543211\nDi,d@x.com,123\nEd,e@x.com,9876543212,https://google.com");
    assert.deepEqual(rows.map((r) => Boolean(r.error)), [false, true, true, true, true]);
    assert.match(parseBulkPartners("name,phone\nA,1").error ?? "", /email/);
  });
  it("parses phones", () => {
    assert.deepEqual(parsePhone("919876543210"), { ok: true, code: "+91", number: "9876543210" });
    assert.deepEqual(parsePhone("0091 9876543210"), { ok: true, code: "+91", number: "9876543210" });
    assert.equal(parsePhone("9.87654321E+9").ok, false);
  });
  it("normalises telegram", () => {
    assert.equal(normalizeTelegram("N/A"), "");
    assert.equal(normalizeTelegram("https://t.me/+AbCd123"), "https://t.me/+AbCd123");
    assert.equal(normalizeTelegram("javascript:alert(1)"), null);
  });
  it("allocates unique, valid slugs", () => {
    const taken = new Set(["aman-singh"]);
    assert.equal(allocateSlug("Aman Singh", "a@x.com", taken), "aman-singh-2");
    assert.equal(allocateSlug("Aman Singh", "b@x.com", taken), "aman-singh-3");
    assert.equal(allocateSlug("अमन", "aman_fx@x.com", taken), "aman-fx");
    assert.equal(allocateSlug("Admin", "c@x.com", taken), "admin-2");
  });
  it("is open to sub-admins and the model accepts a blank telegram", () => {
    assert.equal(subadminMayAccess("/api/admin/partners/bulk"), true);
    assert.equal(new Partner({ name: "Aman", slug: "aman", telegramLink: "" }).validateSync(), undefined);
  });
});
