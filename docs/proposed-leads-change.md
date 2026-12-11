# Proposed Change to `/api/leads` & `Lead` Schema (Not Applied)

Per **Hard Rule 10**, `app/api/leads/route.ts`, `lib/validation/lead.ts`, and `lib/models/Lead.ts` were **left untouched**. `ProLeadForm` uses a two-step UI client-side and submits the full existing payload to `/api/leads`.

If you later want true **step-1 persistence** (saving Name + Phone before step 2 qualification) and **optional email** on direct partner landing submissions, apply the diff below:

## 1. `lib/validation/lead.ts`

```diff
--- a/lib/validation/lead.ts
+++ b/lib/validation/lead.ts
@@ -66,13 +66,22 @@ export const LeadFormSchema = z.object({
     .min(6, "Please enter a valid phone number")
     .max(20, "Phone number is too long"),
-  capital: z.enum(CAPITAL_OPTIONS),
-  email: z
+  stage: z.enum(["step1", "complete"]).default("complete"),
+  leadId: z.string().trim().max(64).optional(),
+  capital: z.enum(CAPITAL_OPTIONS).optional(),
+  email: z
     .string()
     .trim()
     .toLowerCase()
-    .email("Please enter a valid Gmail / Email address"),
+    .email("Please enter a valid Gmail / Email address")
+    .or(z.literal(""))
+    .optional(),
   age: z.coerce
     .number()
     .int("Age must be a whole number")
     .min(18, "Must be at least 18 years old")
-    .max(80, "Must be 80 or younger"),
-  profession: z.enum(PROFESSION_OPTIONS),
+    .max(80, "Must be 80 or younger")
+    .optional(),
+  profession: z.enum(PROFESSION_OPTIONS).optional(),
   country: z.string().trim().min(2, "Please select a country").default("India"),
```

And enforce stage-2 required fields conditionally via `.superRefine(...)`:

```ts
}).superRefine((val, ctx) => {
  if (val.stage === "complete") {
    if (!val.capital) ctx.addIssue({ code: "custom", path: ["capital"], message: "Please select capital range" });
    if (val.age === undefined) ctx.addIssue({ code: "custom", path: ["age"], message: "Please enter your age" });
    if (!val.profession) ctx.addIssue({ code: "custom", path: ["profession"], message: "Please select profession" });
  }
});
```

## 2. `lib/models/Lead.ts`

Relax Mongoose required validators so `"step1"` / `"partial"` partner submissions do not fail schema validation before step 2 completion:

```diff
--- a/lib/models/Lead.ts
+++ b/lib/models/Lead.ts
@@ -50,10 +50,10 @@ const leadSchema = new Schema<ILead>(
     phone: { type: String, required: true, trim: true, index: true },
     countryCode: { type: String, default: "+91", trim: true },
-    email: { type: String, required: function (this: ILead) { return this.source !== "webhook"; }, lowercase: true, trim: true, index: true },
-    age: { type: Number, required: function (this: ILead) { return this.source !== "webhook"; }, min: 18, max: 80 },
-    profession: { type: String, required: function (this: ILead) { return this.source !== "webhook"; }, trim: true },
-    capital: { type: String, required: function (this: ILead) { return this.source !== "webhook"; }, trim: true },
+    email: { type: String, lowercase: true, trim: true, index: true },
+    age: { type: Number, min: 18, max: 80 },
+    profession: { type: String, trim: true },
+    capital: { type: String, trim: true },
     country: { type: String, default: "India", trim: true },
```

## 3. `app/api/leads/route.ts`

- On `stage === "step1"`: create or deduplicate the lead with `name`, `phone`, `country`, and attribution fields, returning `{ ok: true, leadId: String(lead._id) }` without firing final completion automations until `stage === "complete"`.
- On `stage === "complete"` with `leadId`: validate `leadId` matches normalized `phone` (preventing arbitrary IDOR overwrite), update `capital`, `profession`, `age`, and optional `email`, then trigger `triggerLeadAutomations`.
