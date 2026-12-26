# Free Course Link — Multi-Partner Lead Capture System

A high-converting, multi-partner lead capture and attribution system for trading-education free webinars and live Zoom masterclasses. Built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **MongoDB (Mongoose)**, and stateless **JWT session authentication**.

---

## Key Architecture & Capabilities

1. **Multi-Partner, Zero-Redeploy Architecture**:
   - Partners are data in MongoDB, not code. When an administrator creates a partner in `/admin`, the partner landing page is **instantly live** at `domain.com/[slug]` without any code commit or redeployment.
   - On-demand path revalidation updates partner pages in real-time.
   - Reserved slugs (`admin`, `api`, `login`, `_next`, `sitemap`, etc.) are protected from collision.

2. **Dynamic Partner Branding & Color Themes**:
   - Custom hex color palettes (`primaryColor`, `secondaryColor`, `accentColor`) injected via CSS custom properties.
   - Automated text contrast calculation (`getReadableTextColor`) guarantees that CTA buttons and text remain 100% legible in **both Dark and Light modes**.
   - Custom partner logo, mentor bio, hero headline, and Telegram/WhatsApp community links.

3. **High-Converting Single Landing Page**:
   - **Hero Section**: Value proposition, trust badge ("100% Free · Join 60,000+ Enrolled Students"), smooth scroll CTA.
   - **Sticky Lead Form**: Desktop side-by-side sticky placement, accessible via CTA on mobile.
   - **Form Fields**: Full Name, WhatsApp Number with Country Flag/Code dropdown (+91 India default), Trading/Investment Capital, Email, Age (18–80), Profession, Country.
   - **Lead Protection & Duplicate Handling**: Shared client + server Zod validation, E.164 phone normalization, bot honeypot trap, per-IP rate limiting, and intelligent duplicate merging (same phone or email for the same partner updates the record and flags `isDuplicate` without noisy errors).
   - **Instant Thank-You State**: Confetti animation, WhatsApp confirmation message, direct "Join Partner Telegram" button, and optional 6-second auto-redirect.
   - **Visual Educational Pillars**: Interactive SVG charts (price action break-and-retest model, candlestick confirmation visuals, 1:3 asymmetric risk-reward gauge).
   - **How It Works (3 Steps)**: Register → Receive Zoom Link on WhatsApp → Attend Live.
   - **Social Proof Counters**: Animated `CountUp` statistics (60,000+ students, 4.9/5 rating, 92% positive feedback).
   - **FAQ Accordion & Risk Disclaimer**: Compliant copy with mandatory risk notice.

4. **Comprehensive Admin Portal (`/admin`)**:
   - **Overview Dashboard** (`/admin`): Live leads volume, today's leads, 7d/30d pace, daily trend chart with hover tooltips, conversion by status, and breakdown by capital, profession, and country.
   - **Partners Management** (`/admin/partners`): Create, edit, and delete partners with live slug uniqueness checking, real-time light/dark theme color preview, logo upload, active status toggle, 1-click URL copy, and direct page launch.
   - **Leads Data Table** (`/admin/leads`): Server-side paginated table with multi-field search (name, phone, email), filter by partner, status, country, capital, and date range. Inline status updater, lead detail drawer with marketing attribution (UTM source, medium, campaign, referrer, device, IP), CRM notes autosave, bulk status update, bulk delete, and **1-click CSV/Excel export with UTF-8 BOM**.
   - **Partner Performance Leaderboard** (`/admin/performance`): Live leaderboard ranking partners by total leads, 7-day velocity, 30-day velocity, webinar attendance rate, and audience share % with 1-click drill-down to filtered leads.
   - **System Settings** (`/admin/settings`): Configure default root page copy, default Telegram link, and change administrator password.

---

## Getting Started

### 1. Prerequisites
- **Node.js**: v20+ (v26 tested)
- **pnpm**: v9+ (v11 recommended)
- **MongoDB**: MongoDB 6+ instance (local or MongoDB Atlas connection string)

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Configure your variables in `.env`:
```env
# Required MongoDB Connection
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/leadcapture?retryWrites=true&w=majority

# Admin Credentials (Seeded on first run / fallback authentication)
ADMIN_EMAIL=admin@freecourselink.com
ADMIN_PASSWORD=AdminPass123!@#
# Generate a secure 32+ character key: openssl rand -base64 48
ADMIN_SESSION_SECRET=qAfSXZIbpEvKOB5AS5xfeHMLN1QqADKE3b1tBflyxeC64ZVNvsW3B/dtk9xHq1iP

# Canonical Public URL
NEXT_PUBLIC_SITE_URL=https://freecourselink.com

# Cloudinary Storage for Partner Logos (Optional: falls back to persistent local /public/uploads)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### 3. Install Dependencies
```bash
pnpm install
```

### 4. Seed the Database
Run the idempotent seed script to create the administrator account, default system settings, demo partner **Aman Singh** (`/aman-singh`), and initial sample leads:
```bash
pnpm seed
```

Output:
```text
Starting seed script...
Admin user created: admin@freecourselink.com
Default SiteSettings initialized.
Demo partner created: Aman Singh (/aman-singh)
Seeded 4 sample leads.
Seeding complete!
```

### 5. Start Development Server
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) for the generic landing page, [http://localhost:3000/aman-singh](http://localhost:3000/aman-singh) for the demo partner page, and [http://localhost:3000/admin](http://localhost:3000/admin) for the admin console.

---

## Testing & Quality Assurance

Run the test suite verifying phone E.164 normalization, lead validation schema, duplicate detection rules, and partner slug reservation:
```bash
pnpm test
```

Run ESLint verification (0 errors, 0 warnings):
```bash
pnpm lint
```

Run production build:
```bash
pnpm build
```

---

## Partner Landing Page System

Every partner gets their own randomized landing page, generated **once** and saved on the partner document. Page views only read what is saved; nothing is re-randomized on load.

- **Routing**: partners resolve only by `/{slug}`. There is no host/subdomain handling.
- **Brand colour**: a partner configures a single colour (`theme.primaryColor`). The secondary tone, surface tints and button ink are derived from it.
- **Typography**: Inter is the default. Pro pages may also use any pairing in `lib/page-builder/fonts.ts`; those load at view time from Google Fonts or Fontshare (two families per page, nothing added to the build). Every pairing is scaled to a shared x-height so it fits any layout.
- **Icons**: [lucide-react](https://lucide.dev). No emoji anywhere in the UI.
- **Sections** (`components/landing/sections/*`): navbar (9 variants), hero (12), features (12), steps (9), mentor (9), stats (9), testimonials (9), offer (9), FAQ (9), CTA (9), footer (9): 105 layouts. Variants 1-3 (hero/features 1-4) are the original designs and later ones live in `sections/<name>-more.tsx`. Background and interactive effects (Aurora, Beams, DotGrid, Squares, RetroGrid, ChartLines, Particles, StarBorder, SpotlightCard ...) are in `components/landing/fx/`. All variants of a section share one props type and are registered in `components/landing/registry.tsx` (`SECTION_VARIANTS`).
- **Pro library** (`ENABLE_PRO_LIBRARY=true`, needed in every environment that should use it): more layouts per section (`components/landing/pro/sections/*`, registered in `lib/page-builder/pro-registry.ts`), five extra section types (topics, audience, outcomes, compare, agenda; copy in `lib/page-builder/extra-pools.ts`), extra background patterns, and at least 10 sections per generated page, not counting navbar, footer and testimonials (`lib/page-builder/rhythm.ts`). Pages saved earlier keep their layout until they are regenerated or shuffled.
- **Motion**: pages with an animation style are animated by GSAP (`components/landing/motion/gsap-director.ts`), which works from the rendered DOM so new layouts need no animation code; `data-gsap-skip`, `data-gsap-rail` and `data-gsap-line` are the only hints. It is off under `prefers-reduced-motion`.
- **Expressive navbars** (Pro): `components/landing/pro/sections/navbar-creative.tsx` (bubbles, staggered panel, flowing rows, gliding pill, island, condensing bar).
- **React Bits**: `components.json` registers `@react-bits`, and `.mcp.json` sets up the shadcn MCP server for Claude Code. Add a component with `npx shadcn@latest add @react-bits/<Name>-TS-TW`.
- **Copy** (`lib/page-builder/pools.ts`): pool entry 1 is the original text; the rest are alternatives. `{{partnerName}}`, `{{brand}}` etc. are filled from the partner's real data at render time, and partner fields (name, logo, tagline, bio, links, colour) always win over pool copy.
- **Generator** (`lib/page-builder/generate.ts`): `generatePartnerPage(partner, { seed?, legacy? })` uses a seeded mulberry32 PRNG to choose one variant and one content set per section, a theme (10 palette recipes, 3 radii, 4 button styles, 5 type styles, 4 animation presets, 7 page backdrops, 4 card surfaces) and a rule-checked section order (navbar, hero first; CTA, footer last).
- **Saved fields on `Partner`**: `layoutConfig`, `contentConfig`, `themeConfig`, `sectionOrder`, `seed` (null until generated).
- **Testimonials**: the section renders only a partner's own testimonials (add them in the partner form). It is skipped while the list is empty. No testimonial copy is invented.
- **Animations**: CSS + IntersectionObserver (`components/landing/motion`), selected by `themeConfig.animationStyle` through `useAnimationPreset()`: `soft-fade`, `bold-slide`, `typewriter`, `blur-stagger` (`none` for legacy pages). `prefers-reduced-motion` disables all motion.

## IB CRM Lead Onboarding
`POST /api/integrations/ib/onboarding` (Bearer `IB_INTEGRATION_SECRET`) sets up a lead the IB CRM has converted: their Telegram channel (their own, checked, or a new one), a minimal page, and a partner login (ID: the email, password `FirstName@123`, which must be changed on first login). An email that already has an account is left as it is. Each step is stored in `onboardings`, so repeating the call only runs what is not done. `GET ?externalRef=…&check=1` returns the state and makes the lead an admin if they have joined; the scheduler and `/api/telegram/cron` do the same.

New channels need `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, `APP_ENCRYPTION_KEY` and a Telegram account signed in under Admin → Messages → Connections (the oldest admin one, or `TELEGRAM_CHANNEL_ACCOUNT`). Only FCL holds that session. Telegram limits how many public channels one account can have (about 10, or 20 with Premium).

## Partner Telegram Message Preview

In the partner portal's Telegram settings, partners can enter a sample message and preview it in their selected message style before saving that style. These previews are temporary: the sample and result are not saved or sent to a Telegram group. Preview generation is limited to 10 requests per partner per hour.

### Commands

```bash
pnpm add lucide-react         # first time only, if node_modules predates the icon change
pnpm migrate                  # drops subdomain fields/indexes, collapses the old 3-colour theme to 1 colour
pnpm backfill                 # generate + save a page for partners that don't have one
pnpm backfill --legacy        # same, but variant 1 + original copy everywhere (pages look exactly as before)
pnpm backfill --force         # regenerate even partners that already have a page
pnpm dev                      # then open /dev/layouts to preview every variant (404 in production)
```

New partners are generated automatically when created in `/admin/partners`. Use the shuffle button in the partners table (admin only) to regenerate a partner's page. A partner with no saved page is generated and saved once on its first view.

## Logo & Brand Asset Storage

The system includes a dual-storage strategy:
1. **Cloudinary CDN (Cloud Storage)**: If `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are provided in `.env`, uploaded partner logos are uploaded directly to Cloudinary and served via their global CDN.
2. **Local `/public/uploads` Fallback**: If Cloudinary credentials are not provided, files are written directly to `public/uploads/` with unique cryptographically random names and served directly by Next.js.
3. **SVG Sanitization**: All uploaded SVG files are sanitized to strip any executable scripts, `onload`, `onclick`, `onerror`, or dangerous XML entities before saving.

---

## Deployment Steps

### On Vercel
1. Push this repository to GitHub/GitLab.
2. Import the project in Vercel.
3. Add the environment variables from `.env.example` in Vercel Settings > Environment Variables.
4. Deploy! Run `pnpm seed` via a one-off task or connect locally to seed the admin account.

### On Docker / VPS / Railway
1. Build the production container:
   ```bash
   pnpm build
   pnpm start
   ```
2. Set up reverse proxy (Nginx or Caddy) with SSL termination forwarding port 3000.

---

## Public Lead Intake API

`POST /api/leads` accepts JSON submissions from the site or another project. It is intentionally public and does not
require a session or API key. Cross-origin browser clients are allowed (`Access-Control-Allow-Origin: *`); preflight
`OPTIONS` requests are supported. Send JSON with `Content-Type: application/json`.

Required fields: `name`, `phone`, `email`, `age`, `profession`, and `capital`. Profession and capital values must
match the options in [`lib/validation/lead.ts`](./lib/validation/lead.ts). `countryCode` defaults to `+91`,
`country` defaults to `India`, and `partnerSlug` is optional. Invalid JSON or fields return HTTP 400, rate limits
return 429, and unexpected server errors return a JSON response with HTTP 500.

---

## Security & Compliance
- **Stateless HTTP-Only JWT Cookies**: Admin session token (`fogm_admin`) with SameSite Strict protection.
- **Timing-Safe Password Verification**: Scrypt + cryptographic salt comparison via `crypto.timingSafeEqual`.
- **IP Rate Limiting**: Redis/MongoDB TTL sliding window counters protecting `/api/leads` and `/api/admin/login`.
- **Security Headers**: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- **Educational Disclaimer**: Mandatory financial risk disclaimers across all landing pages and emails.
