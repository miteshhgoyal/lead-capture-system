import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { normalizePhone, LeadFormSchema, resolveLeadState } from "../lib/validation/lead";
import { validateLeadClient } from "../lib/validation/lead-client";
import { getStatesForCountry } from "../lib/locations/states";
import { PartnerSignupSchema } from "../lib/validation/partner-portal";
import { LeadForm } from "../components/landing/LeadForm";
import { ProLeadForm } from "../components/landing/ProLeadForm";
import { PartnerSignupForm } from "../components/partner/PartnerSignupForm";

describe("Lead Validation & Normalization", () => {
  it("normalizes standard 10-digit Indian numbers to E.164", () => {
    const normalized = normalizePhone("9876543210", "+91");
    assert.equal(normalized, "+919876543210");
  });

  it("handles numbers with spaces, hyphens, and leading zero", () => {
    const normalized = normalizePhone("098765-43210", "+91");
    assert.equal(normalized, "+919876543210");
  });

  it("preserves international numbers already starting with +", () => {
    const normalized = normalizePhone("+1 (555) 123-4567", "+1");
    assert.equal(normalized, "+15551234567");
  });

  it("validates valid lead form payload successfully", () => {
    const payload = {
      name: "Rahul Sharma",
      countryCode: "+91",
      phone: "9876543210",
      capital: "₹1L–₹5L",
      email: "rahul.sharma@gmail.com",
      age: 26,
      profession: "Salaried",
      country: "India",
      state: "Maharashtra",
      experience: "Beginner",
    };

    const parsed = LeadFormSchema.safeParse(payload);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.name, "Rahul Sharma");
      assert.equal(parsed.data.email, "rahul.sharma@gmail.com");
      assert.equal(parsed.data.age, 26);
    }
  });

  it("rejects invalid email and underage submissions", () => {
    const payload = {
      name: "Rahul",
      countryCode: "+91",
      phone: "9876543210",
      capital: "₹1L–₹5L",
      email: "invalid-email-format",
      age: 16, // Under 18
      profession: "Student",
      country: "India",
      state: "Maharashtra",
      experience: "Beginner",
    };

    const parsed = LeadFormSchema.safeParse(payload);
    assert.equal(parsed.success, false);
    if (!parsed.success) {
      const paths = parsed.error.issues.map((i) => i.path[0]);
      assert.ok(paths.includes("email"));
      assert.ok(paths.includes("age"));
    }
  });

  it("detects honeypot submission", () => {
    const payload = {
      name: "Bot User",
      countryCode: "+91",
      phone: "9876543210",
      capital: "₹1L–₹5L",
      email: "bot@spammer.com",
      age: 25,
      profession: "Student",
      country: "India",
      state: "Delhi",
      experience: "Intermediate",
      hp_company: "SpamCorp LLC",
    };

    const parsed = LeadFormSchema.safeParse(payload);
    assert.equal(parsed.success, true);
    // Honeypot is present, server drops it
    assert.equal(parsed.data?.hp_company, "SpamCorp LLC");
  });

  it("requires trading experience and an Indian state for India", () => {
    const base = { name: "Rahul", countryCode: "+91", phone: "9876543210", capital: "₹1L–₹5L", email: "r@gmail.com", age: 26, profession: "Salaried", country: "India" };
    const noExp = LeadFormSchema.safeParse({ ...base, state: "Goa" });
    assert.equal(noExp.success, false);
    assert.deepEqual(resolveLeadState("India", "goa"), { ok: true, state: "Goa" });
    assert.deepEqual(resolveLeadState("India", "Atlantis"), { ok: false });
    assert.deepEqual(resolveLeadState("UAE", ""), { ok: true, state: "Outside India" });
    const client = validateLeadClient({ ...base, state: "", experience: "Expert" });
    assert.equal(client.ok, false);
    if (!client.ok) {
      assert.ok(client.fieldErrors.state);
      assert.ok(client.fieldErrors.experience);
    }
    const abroad = validateLeadClient({ ...base, country: "UAE", state: "", experience: "Above intermediate" });
    assert.equal(abroad.ok && abroad.data.state, "Outside India");
  });

  it("fetches states dynamically per country and validates non-India states", () => {
    const inStates = getStatesForCountry("India");
    assert.ok(inStates.includes("Maharashtra"));
    const usStates = getStatesForCountry("United States");
    assert.ok(usStates.includes("California"));
    assert.ok(usStates.includes("Texas"));
    const aeStates = getStatesForCountry("United Arab Emirates");
    assert.ok(aeStates.includes("Dubai"));
    assert.deepEqual(getStatesForCountry("Other Country"), []);

    assert.deepEqual(resolveLeadState("United States", "california"), { ok: true, state: "California" });
    assert.deepEqual(resolveLeadState("United States", "Atlantis"), { ok: false });
    assert.deepEqual(resolveLeadState("Other Country", ""), { ok: true, state: "Outside India" });

    const base = {
      name: "Rahul",
      countryCode: "+971",
      phone: "501234567",
      capital: "₹1L–₹5L",
      email: "r@gmail.com",
      age: 26,
      profession: "Salaried",
      country: "United States",
      experience: "Beginner",
    };
    const missingUsState = validateLeadClient({ ...base, state: "" }, { availableStates: usStates });
    assert.equal(missingUsState.ok, false);
    const validUs = validateLeadClient({ ...base, state: "california" }, { availableStates: usStates });
    assert.equal(validUs.ok && validUs.data.state, "California");
    assert.equal(validUs.ok && validUs.data.countryCode, "+971");
  });

  it("renders native select for state (no custom combobox) and single email/login input on partner signup", () => {
    const leadHtml = renderToString(createElement(LeadForm, { partnerSlug: "test" }));
    assert.ok(!leadHtml.includes('role="combobox"'));
    assert.ok(leadHtml.includes("Select your state"));
    assert.ok(!leadHtml.includes("India (+91)"));

    const proHtml = renderToString(createElement(ProLeadForm, { partnerSlug: "test" }));
    assert.ok(!proHtml.includes('role="combobox"'));
    assert.ok(proHtml.includes("Select your state"));
    assert.ok(!proHtml.includes("India (+91)"));

    const fakeRouter = {
      back: () => {},
      forward: () => {},
      refresh: () => {},
      push: () => {},
      replace: () => {},
      prefetch: () => {},
    } as unknown as AppRouterInstance;
    const signupHtml = renderToString(
      createElement(AppRouterContext.Provider, { value: fakeRouter }, createElement(PartnerSignupForm))
    );
    assert.equal((signupHtml.match(/placeholder="you@email\.com"/g) || []).length, 1);

    const parsedSignup = PartnerSignupSchema.safeParse({
      name: "Test Academy",
      slug: "test-academy",
      password: "password123",
      email: "owner@example.com",
      phoneCountryCode: "+91",
      phoneNumber: "9876543210",
      telegramLink: "https://t.me/testacademy",
    });
    assert.equal(parsedSignup.success, true);
  });
});
