import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Partner } from "../lib/models/Partner";

describe("Partner model keeps onboarding fields", () => {
  it("does not drop contact, Bynix and club fields", () => {
    const p = new Partner({
      name: "Aman",
      slug: "aman",
      telegramLink: "https://t.me/aman",
      email: "A@B.com",
      phoneCountryCode: "+91",
      phoneNumber: "9876543210",
      bynixReferralLink: "https://bynix.example/ref/1",
      telegramUserId: "12345",
    });
    assert.equal(p.email, "a@b.com");
    assert.equal(p.phoneCountryCode, "+91");
    assert.equal(p.phoneNumber, "9876543210");
    assert.equal(p.bynixReferralLink, "https://bynix.example/ref/1");
    assert.equal(p.telegramUserId, "12345");
    assert.equal(p.club?.status, "not_started");
    assert.equal(p.bynix?.status, "not_started");
  });
});
