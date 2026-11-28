import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { channelUsername, normUsername, parseTelegramLink } from "../lib/telegram/links";
import { personalize, replaceSenderNames } from "../lib/telegram/personalize";
import { PartnerSchema } from "../lib/validation/partner";
import { PartnerSelfUpdateSchema } from "../lib/validation/partner-portal";

describe("Telegram landing-page links", () => {
  it("reads the username of public channel links", () => {
    assert.equal(channelUsername("https://t.me/AmanTrades"), "amantrades");
    assert.equal(channelUsername("t.me/amantrades/"), "amantrades");
    assert.equal(channelUsername("https://telegram.me/amantrades?start=1"), "amantrades");
    assert.equal(channelUsername("https://t.me/s/amantrades"), "amantrades");
    assert.equal(channelUsername("@amantrades"), "amantrades");
  });

  it("recognises private invite links and junk", () => {
    assert.deepEqual(parseTelegramLink("https://t.me/+AbCdEf123"), { kind: "invite" });
    assert.deepEqual(parseTelegramLink("https://t.me/joinchat/AbCdEf"), { kind: "invite" });
    assert.deepEqual(parseTelegramLink("https://example.com/amantrades"), { kind: "unknown" });
    assert.deepEqual(parseTelegramLink(""), { kind: "unknown" });
    assert.equal(channelUsername("https://t.me/c/12345/6"), null);
  });

  it("normalises usernames reported by the bot", () => {
    assert.equal(normUsername("@AmanTrades"), "amantrades");
    assert.equal(normUsername(""), null);
    assert.equal(normUsername("no spaces allowed"), null);
  });
});

describe("Broadcast personalisation", () => {
  const partner = { name: "Aman Singh", slug: "aman", telegramLink: "https://t.me/amantrades" };

  it("swaps admin names for the partner's name, whole words only, case-insensitive", () => {
    const out = personalize("Hi, Rahul Sir here. RAHUL SIR will go live. Rahul Sirsa is someone else.", partner, { senderNames: ["Rahul Sir"] });
    assert.equal(out, "Hi, Aman Singh here. Aman Singh will go live. Rahul Sirsa is someone else.");
  });

  it("prefers the longest name", () => {
    const out = replaceSenderNames("Join OneStock Trading Academy today, OneStock rocks", "Aman", ["OneStock", "OneStock Trading Academy"]);
    assert.equal(out, "Join Aman today, Aman rocks");
  });

  it("fills placeholders", () => {
    const out = personalize("{name} live now: {link} · {{telegram}}", partner, { senderNames: [], siteUrl: "https://site.com/" });
    assert.equal(out, "Aman Singh live now: https://site.com/aman · https://t.me/amantrades");
  });

  it("never replaces a name that is part of the partner's own name", () => {
    assert.equal(replaceSenderNames("Aman Singh says hi", "Aman Singh", ["Aman", "aman singh"]), "Aman Singh says hi");
  });
});

describe("Partner contact validation", () => {
  const base = { name: "Aman", slug: "aman", telegramLink: "https://t.me/aman" };

  it("requires phone and email when the admin creates a partner", () => {
    assert.equal(PartnerSchema.safeParse(base).success, false);
    const ok = PartnerSchema.safeParse({ ...base, email: "A@B.com", phoneCountryCode: "+91", phoneNumber: "98765 43210" });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.phoneNumber, "9876543210");
      assert.equal(ok.data.email, "a@b.com");
    }
  });

  it("rejects a country code inside the number field or a bad dial code", () => {
    assert.equal(PartnerSchema.safeParse({ ...base, email: "a@b.com", phoneCountryCode: "91", phoneNumber: "9876543210" }).success, false);
    assert.equal(PartnerSchema.safeParse({ ...base, email: "a@b.com", phoneCountryCode: "+91", phoneNumber: "+919876543210" }).success, false);
  });

  it("lets a partner save or clear their Bynix referral link", () => {
    assert.equal(PartnerSelfUpdateSchema.safeParse({ bynixReferralLink: "https://bynix.example/ref/abc" }).success, true);
    assert.equal(PartnerSelfUpdateSchema.safeParse({ bynixReferralLink: "" }).success, true);
    assert.equal(PartnerSelfUpdateSchema.safeParse({ bynixReferralLink: "javascript:alert(1)" }).success, false);
  });
});
