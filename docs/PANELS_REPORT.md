# Free Course Link: complete panels report

Every panel, page, tab and section, the data each one shows, what can be done there, and who can see it.

- **Basis:** read from the source code at commit `226ca0a` on 29 December 2026. The app was not run for this report, so nothing here is a live test.
- **Scope:** admin, sub-admin, trader, partner and public sides, plus the Telegram bot, integrations, background jobs, data and limits.
- **Problems found while reading** are collected in [section 15](#15-problems-and-gaps-found-while-reading).
- **Update, 1 January 2027:** F1 to F6 and the failing test in section 15 are fixed. See [FCL_PANEL_AUDIT.md](../FCL_PANEL_AUDIT.md).

## Contents

1. [What the product is](#1-what-the-product-is)
2. [The whole structure at a glance](#2-the-whole-structure-at-a-glance)
3. [Roles, sign-in and access](#3-roles-sign-in-and-access)
4. [Admin panel, page by page](#4-admin-panel-page-by-page)
5. [Sub-admin view](#5-sub-admin-view)
6. [Trader view](#6-trader-view)
7. [Partner portal](#7-partner-portal)
8. [AutoDM, partner side](#8-autodm-partner-side)
9. [Public side](#9-public-side)
10. [Telegram bot](#10-telegram-bot)
11. [Integrations and background jobs](#11-integrations-and-background-jobs)
12. [Stored data](#12-stored-data)
13. [End-to-end flows](#13-end-to-end-flows)
14. [Settings, configuration and limits](#14-settings-configuration-and-limits)
15. [Problems and gaps found while reading](#15-problems-and-gaps-found-while-reading)

---

## 1. What the product is

A partner-led lead capture platform.

- A **partner** gets a public page at `/<slug>`.
- Visitors fill a form on it and become **leads** of that partner.
- Leads are matched by phone number against a separate **Sales CRM** database to get **revenue** and the partner's **share**.
- The company posts to every partner's **Telegram** channel, either as written or rewritten by AI in the partner's style.
- Partners can also auto-reply on **Instagram / Facebook** (AutoDM).

| Audience | Signs in at | Lands on |
|---|---|---|
| Admin (super admin or admin) | `/admin/login` | `/admin` |
| Sub-admin | `/admin/login` | `/admin/overview` |
| Trader | `/admin/login` | `/admin/messages` |
| Partner | `/partner/login` | `/partner/portal` |
| Visitor / lead | no sign-in | `/`, `/<slug>` |

---

## 2. The whole structure at a glance

### 2.1 Admin (full admin)

```text
Sidebar
├── Growth
│   ├── Dashboard                      /admin
│   │   ├── tab: Leads
│   │   │   ├── range 7D · 30D · 90D · All, "View All Leads"
│   │   │   ├── tiles: Total Leads · Today's Leads · Active Partners
│   │   │   ├── chart: Leads Over Time
│   │   │   ├── Top Partners by Leads
│   │   │   └── Trading Capital · Profession · Top Countries · Top States · Trading Experience
│   │   └── tab: Growth and Telegram   ?tab=growth
│   │       ├── filters
│   │       ├── 12 tiles
│   │       ├── charts: Clicks and registrations · Followers
│   │       └── Next scheduled messages
│   ├── Messages                       /admin/messages
│   │   ├── tab: New message           (Send as written | AI rewrite for each partner)
│   │   ├── tab: Calendar
│   │   ├── tab: History               (Messages | AI broadcasts | AI delivery log)
│   │   └── tab: Channels and bots     (bots, views account, connect, channels table, company bot)
│   ├── Analytics                      /admin/analytics
│   │   ├── tab: Summary
│   │   ├── tab: Channels              (list → channel detail → posts)
│   │   └── tab: Partners              (list, side-by-side compare)
│   └── AutoDM                         /admin/autodm
│       └── tabs: Feature toggles · Readiness · Accounts · Logs · Limits · Danger zone
├── Business
│   ├── Partners                       /admin/partners
│   │   ├── tiles, table, filters, Bulk Add drawer
│   │   ├── partner form: Details · Page content · Branding · Design and layout · Status, share and login
│   │   └── revenue page               /admin/partners/[id]/revenue
│   ├── Leads                          /admin/leads
│   │   ├── tab: All leads             (table → lead drawer)
│   │   └── tab: Webhooks
│   ├── Payments                       /admin/payments
│   ├── Bynix links                    /admin/bynix
│   │   ├── tab: Account links
│   │   └── tab: Tracking links
│   └── Team                           /admin/users
└── Settings                           /admin/settings
    ├── Landing Page Defaults
    ├── Onboarding & Telegram
    └── Administrator Password
```

### 2.2 Sub-admin

```text
Growth:   Dashboard (/admin/overview) · Messages · Analytics
My Area:  My Partners · Bynix links · My Tree (/admin/team)
```

### 2.3 Trader

```text
Messages (New message = AI only · History · Channels, read-only) · Analytics (Summary only)
```

### 2.4 Partner

```text
Overview
├── Dashboard          /partner/portal
├── My Leads           /partner/portal/leads
└── Revenue            /partner/portal/revenue
Channels & Page
├── Telegram           /partner/portal/telegram
├── AutoDM             /autodm                (only when the admin enables it)
│   ├── Automations, New, Edit
│   ├── Leads · Conversations · Analytics     (no menu link, see section 15)
│   └── Connected / Error result screens
└── (My Page           /partner/portal/my-page, switched off)
Footer: Settings       /partner/portal/account
Top bar: My Public Page · quick navigation (Ctrl+K / ⌘K) · user menu · Sign out
```

### 2.5 Public

```text
/                      Partner Program page with the 4-step partner sign-up
/<slug>                Partner landing page with the lead form
/partner/join          Partner sign-up
/partner/login         Partner sign-in
/partner/change-password   Forced first password change
/go/<code>             Tracking link redirect
/autodm/r/<token>      Tracked link inside an AutoDM message
/privacy · /terms · /contact · /data-deletion · /autodm/data-deletion-status/<code>
```

---

## 3. Roles, sign-in and access

### 3.1 Roles

| Role | Created by | Sees |
|---|---|---|
| Super admin | Server settings (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) or its database record | Everything |
| Admin | Database record | Everything. There is no screen that creates another one |
| Sub-admin | Admin, on Team | Own tree only: self, sub-admins below, and their partners |
| Trader | Admin, on Team | AI broadcasts and Analytics |
| Partner | Self sign-up, admin, sub-admin, bulk CSV, or the IB CRM | Own data only |

### 3.2 Sessions

| | Staff | Partner |
|---|---|---|
| Cookie | `fogm_admin` | `fogm_partner` |
| Lifetime | 24 hours | 7 days |
| Ends early when | Password changes or account is deactivated (sub-admin and trader, within about 30 s) | Password changes or partner is made inactive |
| Login rate limit | 8 per 15 min per IP | 8 per 15 min per IP and login ID |

### 3.3 How access is enforced

1. `proxy.ts`: no cookie on `/admin*` goes to `/admin/login?from=`; `/api/admin*` answers 401. Sub-admins and traders are held to an allow list (403 or redirect to their home). Security headers are added.
2. Each API checks the role again (`lib/admin-auth.ts`, `lib/admin-route.ts`).
3. Sub-admin data is filtered to their tree (`lib/admin-scope.ts`, using who created each sub-admin and partner).

### 3.4 Page access matrix

| Page | Admin | Sub-admin | Trader |
|---|:-:|:-:|:-:|
| Dashboard `/admin` | yes | no (has `/admin/overview`) | no |
| Messages | yes | yes, "as written" only | yes, AI only |
| Analytics | yes | yes | Summary only |
| AutoDM | yes | no | no |
| Partners | yes | own tree | no |
| Partner revenue | yes | own tree, contacts masked | no |
| Leads and webhooks | yes | no | no |
| Payments | yes | no | no |
| Bynix links | yes | own link and tree | no |
| Team `/admin/users` | yes | no | no |
| My Tree `/admin/team` | reachable | yes | no |
| Settings | yes | no | no |

---

## 4. Admin panel, page by page

### 4.0 Shared shell and sign-in

**`/admin/login`**: "Admin Console", email and password. A failed try waits 600 ms.

**Shell** (also used by the partner portal): collapsible sidebar, page title header, quick navigation (Ctrl+K / ⌘K), "Live Site" link, user menu showing the role (Super Admin, Administrator, Sub-admin, Trader) with a settings link and Sign out.

### 4.1 Dashboard (`/admin`)

#### Tab: Leads

| Section | Data shown |
|---|---|
| Controls | 7D / 30D / 90D / All, "View All Leads" |
| Total Leads tile | All-time count; "N in last 30 days" |
| Today's Leads tile | Today; "N in last 7 days"; change against the daily average |
| Active Partners tile | Live partner landing pages |
| Leads Over Time | Daily registrations across all partners (area chart) |
| Top Partners by Leads | Top 10 with % of total, "Manage Partners" |
| Trading Capital | Count per capital range |
| Profession | Count per profession |
| Top Countries | Top 8 |
| Top States | Top 10 |
| Trading Experience | Count per level |

The range changes the chart, breakdowns and top partners. The three tiles stay all-time. Data: `/api/admin/stats`, cached 15 s.

#### Tab: Growth and Telegram

(`/admin/overview` sends a full admin here.)

- **Filters:** Today / 7 days / 30 days / This month / Custom (India time, up to 366 days); sub-admin, source, partner, channel. Each number is compared with the previous equal period.
- **Tiles (12):** Partners, Sub-admins below, Channels, Bot subscribers, Registrations, Link clicks, Bynix clicks, Bynix sign-ups, Messages delivered, Messages failed, Channel followers, Post views.
- **Charts:** Clicks and registrations; Followers (appears after two daily snapshots).
- **Next scheduled messages:** next 5, with "All messages".
- Data cached 30 s.

### 4.2 Messages (`/admin/messages`)

Header: "Write, send and schedule Telegram messages, and manage the channels they go to." with Refresh.

#### Tab: New message

Two modes.

| | Send as written | AI rewrite for each partner |
|---|---|---|
| Who | Admin, sub-admin | Admin, trader |
| Text limit | 3,500 (1,024 as a caption with files) | 4,000 (1,024 with files) |
| Tags | `{name}` `{partner}` `{page}` `{bynix}` | `{name}` `{link}` `{telegram}` |
| Goes to | Chosen recipients | Partner channels |
| When | Send now or Schedule | Now |

**Attachments (both modes):** JPG, PNG, WebP, GIF, MP4, MOV. Up to 10 files, 48 MB total, photos up to 10 MB, a GIF must be alone. Paste or drag and drop. Uploaded in 900 kB parts with 3 retries.

**Send as written, "Send to" section:**
- Groups: each sub-admin's users, "Admin's own users" (full admin), "Self-registered users"; Select all / Select none.
- "Only specific partners" with "Find a partner".
- Two audiences: "People who started the bot" and "Their channels".
- Send now, or Schedule with date and time (India time).
- Live recipient count, then a confirm box with counts per group. A repeated click cannot send twice; if the count changed meanwhile, it is refreshed first.

**AI rewrite, extra sections:**
- "Which channels": all connected partner channels, or only landing page channels.
- "Send automatically" (on by default). Off means partners approve each message, unless they turned on auto-approve.
- **Promote Broker:** 3 templates (Recommendation, Before the session, For new members), `{broker_link}` becomes each channel's Bynix link (partner's own, else the team's; channels with none are left out), a preview, and 12 style variations. The link is hidden from the AI and put back afterwards.
- Limit: 60 broadcasts per hour.

#### Tab: Calendar (not for traders)

Month grid, Monday to Sunday, India time. Previous and next month, filters including status, a list for the chosen day, and a message drawer on click.

#### Tab: History

Three views. Admin sees all three, sub-admin only "Messages", trader only the two AI ones.

**Messages**
- Filters including status, search, refresh.
- Columns: Message (sender, files), Time, Status, Recipients, Sent, Failed (and blocked).
- Statuses: Scheduled, Sending, Sent, Partly sent, Failed, Cancelled.
- Drawer: files, counts including "not confirmed", paged recipient list, Export recipients (CSV), Cancel message (scheduled or sending), Try failed again.
- Recipient statuses: Waiting, Sending, Sent, Failed, Blocked the bot, Not confirmed, Cancelled.

**AI broadcasts**
- Search, refresh, pages; refreshes every 5 s.
- Row: date, creator, channel count, badges (landing pages, Broker promo, files, Auto-send or Partner approval, status counts), last sent, Log button.
- Drawer: files, text, "Delete from all channels", "Retry N failed rewrites", and one card per delivery: partner, channel, @name, landing page or old group, style, Auto badge, status, preview, "Personalised text sent to the AI", error stage, time.
- Statuses: Rewriting, Awaiting partner, Sending, Sent, Rejected, Failed, Expired, Deleted.

**AI delivery log**
- Tiles: Sent in last 24h, Failed in last 24h, Last message sent.
- Columns: Date, Partner / channel, Message, Status. Filters: status, sent date; search; 25 per page.
- Select up to 500 and "Delete from channels" (Telegram may refuse posts older than 48 hours).
- Drawer: original broadcast, creator, Telegram message number.
- Can be narrowed to one channel, partner or broadcast, with "Show all".

#### Tab: Channels and bots

| Section | Contents |
|---|---|
| Bots | Company bot and its subscriber count. Optional "Use my own bot" with a BotFather token (stored encrypted, never shown again); Connect, Reconnect, Disconnect. Disconnecting makes scheduled messages through it fail |
| Telegram account for views | Sign in by phone, code and 2FA password. Used only to read views and channel statistics. Update now, Remove |
| Connect a channel | Opens the bot; the page checks every 3 s; `@username` check as a fallback; request expiry |
| Share a connect link | Create, Copy, Regenerate. Never expires, works for any number of people; channels connect to the creator's account |
| Channel tiles (full admin) | Connected (channels and old groups), Partners with landing channel, Wrong landing channel, Last message sent |
| Channel table (full admin) | Channel (badges: Landing page, Group (old), Detected by site, Own bot, not the landing link), Partner (assignable for team-managed channels), Status (since / why disconnected), Messages (sent, 24 h, in progress, failed), Last sent, Messages and Disconnect buttons. Filters: Status (Connected by default), Type; search. Disconnect needs typing `DISCONNECT` |
| Company bot setup and webhook (full admin, collapsed) | Whether `BOT_TOKEN`, `OWNER_ID`, `GEMINI_API_KEY` are set; mode; owner groups; groups waiting for a link; webhook status, expected and actual address, waiting updates, last error; "Connect webhook to this site" |

### 4.3 Analytics (`/admin/analytics`)

"Followers, views and traffic quality from Telegram and our own links."

#### Tab: Summary

- Date presets.
- Tiles: Total audience, Audience growth, Post views (posts, average per post), Reactions, Forwards, Engagement rate (reactions plus forwards per view).
- A notice when views are unavailable (needs the Telegram views account).
- Charts: Total audience; Views by post date.
- Recent broadcasts (latest 20): Message, Channels, Views, Average per channel, Reactions, Forwards.

#### Tab: Channels

- Columns: Channel, Followers, Growth, Joined, Left, Views, Reactions, Forwards, Engagement, Clicks, Quality.
- Channel detail: Followers, Growth, Joined (tracked since), Left, Views, Views per post, Reactions and rate, Forwards, Engagement rate, Stayed 1 / 7 / 30 days; charts Followers and "Joined and left"; Quality score with its parts; posts table (Post with Open link, Posted, Views, Reactions by emoji, Forwards, Engagement) with search.

#### Tab: Partners

- "Side by side": up to 4 partners across Channels, Followers, Views, Views per follower, Reaction rate, Engagement, Stayed 1/7/30, Unique clicks, Registrations, Bynix sign-ups, Quality.
- Columns: Partner (owner), Channels, Followers, Growth, Views, Engagement, Stayed 7 days, Clicks, Registrations, Bynix sign-ups, Quality.
- Missing data reads "Not available"; totals include only channels that have data.

#### Quality score

| Part | Points | Full marks at |
|---|---|---|
| 7-day retention | 30 | 100% |
| Views per follower | 25 | 50% |
| Sign-up rate | 20 | 20% |
| Reaction rate | 15 | 5% |
| Click rate | 10 | 5% |

At least 3 parts are needed. Badge: green from 60, amber from 30.

### 4.4 AutoDM (`/admin/autodm`)

"Instagram / Facebook comment and DM automation: feature switches, readiness, accounts, logs and limits." Full admin only.

| Tab | Sections and data |
|---|---|
| Feature toggles | Cards: Master switch, Platforms, Triggers, Features, Safety, Rollout (switches listed in 14.3); **Audit trail** (When, Who, Action, Key, Change, IP; last 60). Turning AutoDM on lists any missing server settings; a developer override exists outside production |
| Readiness | Environment checklist (set or not set, never values), Ready / Not ready, Mock mode badge; tiles: Last webhook received, Last successful DM, Queue depth, Failed jobs, Tokens expiring soon, Graph API version |
| Accounts | Account, Owner, Platform, Status, Token expires; Enable, Disable, Force disconnect |
| Logs | Type: Automation runs / Webhook events / Audit log; status and date filters; row count; redacted payload; Replay for runs skipped because sending was off; 25 per page |
| Limits | Limits and Retention numbers (14.3) |
| Danger zone | Run the scheduler now; Pause all automations; Purge one partner's AutoDM data (type the partner ID twice) |

### 4.5 Partners (`/admin/partners`)

"Pages, leads, revenue and share for every partner. Click a row to edit."

**Header:** Bulk Add, Add New Partner.

**Tiles:** Partners (active), Leads via partners, Revenue from partner leads, Partner share (total).

**Table**

| Column | Shows |
|---|---|
| Partner | Name; badges No Telegram, Self sign-up, "By <sub-admin>" |
| Leads | Last 30 days and date joined |
| Setup | 5 steps: Contact, Channel, Bynix, Club, Leads. Hover shows verified phone and email, Bynix status, club status, error and ID, channels and posts sent |
| Revenue | Share percent and value, link to the revenue page |
| Active | On/off switch |
| Actions | Edit; menu: Open page, Copy link, View leads, Revenue details, Reset password, Regenerate page, Delete partner |

Search by name, slug, email or login ID. Filters: Status; Created via (Self sign-up, Added by admin, By a sub-admin). Sort: Newest, Most leads, Most revenue, Highest share. 25 per page; cards on mobile. A "Partner Page is LIVE" banner appears after creating one.

#### Partner form

| Tab | Sections and fields |
|---|---|
| Details | **Identity:** name\*, page link\* (live availability). **Contact:** official phone\*, official email\*. **Community:** Telegram channel link\*, WhatsApp link. Also the club note and Bynix referral link |
| Page content | **Headline and bio:** tagline, mentor bio. **Intro video:** YouTube, Vimeo or Cloudinary MP4. **Social links:** YouTube, Instagram, X, Website. **Testimonials:** up to 6 (name, role or city, quote) |
| Branding | **Landing page:** page style (full or minimal) and colour mode (auto, light, dark). **Logo or profile picture:** up to 2 MB, logo style. **Page colour** with light and dark preview |
| Design and layout | Existing partners with a Pro style only. Own save buttons (see below) |
| Status, share and login | **Status:** Partner Page Active (off means 404 and no sign-in). **Business share:** 0 to 100%, admin only. **Portal login:** login ID and password (8+), saved separately |

Closing with unsaved changes asks to discard. A new partner's layout is randomised once. Changing phone or email also moves the club account login.

**Design and layout tab**
- **Image Hero** (admin only): up to several images, cutout or photo (PNG, JPG, WebP), hero layout, image position and size, "Show the stats row", preview size.
- **Curated Styles:** Editorial Journal, Studio Minimal, Terminal Blueprint, Cinema Stage, Warm Atelier, Bold Campus, Interactive Lab, Architectural Dark Grid, Terminal Dark, Cinema Dark, Brutalist Stone, Nocturne Atelier.
- **Live preview** of a chosen variant: Apply, Try another, Cancel.
- **Section variants**, per section: pick, Shuffle, Undo, Reset, Lock. Sections: Navigation Bar, Hero & Form, Topic Strip, Curriculum Highlights, Who It Is For, What You'll Learn, Before and After, How It Works, Outcomes, Mentor Bio, Testimonials, Free Pass Offer, Agenda, FAQ, Final Call to Action, Footer.
- **Shuffle unlocked page.**

**Delete partner:** leads keep a copy of the partner name and slug.

#### Bulk Add drawer

Upload a CSV or paste rows: `name, email, phone, telegram` (header optional, any order; comma, semicolon or tab). Up to 200 rows. Telegram is optional; a number without a country code is saved as +91. Preview shows errors per row and duplicate emails are refused. Results: Copy all links, Copy with names, Download CSV, skipped rows. A sample CSV is offered.

#### Partner revenue page (`/admin/partners/[id]/revenue`)

- Header: name, slug, share %, the active revenue rules; links back to Partners and to Payments.
- Tiles: Revenue, Partner share, Payments, Paying customers.
- **Earnings & share trend** (7D / 30D / 90D / All).
- **By product:** Product, Payments, Customers, Revenue, Partner share.
- **By customer:** name, phone, email, number paid, total, share; expands to the join date and each payment (Paid on, Product, Amount, Share).
- A banner appears when the Sales database is unreachable.

### 4.6 Leads (`/admin/leads`, full admin)

#### Tab: All leads

**Header:** lead count, Export Data (CSV of the filtered list, 22 columns including IP, device and notes).

**Search:** name, phone, email.

**Filters:** Partner (including Direct), Status (New, Contacted, Joined, Not Interested), Capital, Age (18–24 to 55+), Country, State, Experience, Created date; also Profession, Duplicates (hide or only), Source (Partner page, Direct, Webhook), Device, UTM Source.

**Bulk:** select rows, set a status, or delete.

**Table:** Lead (name, DUP badge, email), Phone (WhatsApp link), Profile (capital, age, profession, state), Source (partner, UTM), Date, Status (change in place), Delete. 20 per page, up to 100.

**Lead drawer:** phone, capital, age and profession, country and state, experience; attribution (partner, slug, source, device, UTM source, medium, campaign, referrer); notes with save; Delete lead.

#### Tab: Webhooks

Lets a partner send leads from their own form.

- **Create:** name/tag, optional partner.
- **List:** Active or Disabled, partner, last lead, totals (all, 7 days, joined).
- **Copy setup:** full instructions, including the secret.
- **Manage drawer:** URL, secret (show/copy), Rename, Disable/Enable, New secret, Delete (type the tag to confirm).

### 4.7 Payments (`/admin/payments`, full admin)

"Every payment from the Sales CRM that came from a partner's lead."

**Revenue rules card** (applies to every revenue number in the product)
- Only count payments paid between a start and end date (India time).
- Only count payments made after the lead came from the partner.
- Save rules.

**Tiles:** Revenue (filtered), Partner share, Payments (with paying customers), Partners.

**Table:** Paid on, Partner (Inactive badge, revenue link), Lead (Shared badge, phone, email), Product (source: Payments or Webhook, and kind), Amount, Partner share and %, Transaction, Lead signed up.

**Filters:** Partner, Product, Source, Paid on, Amount; search, sort, Refresh (fresh read), Export CSV.

The Sales CRM is read only, joined on the last 10 digits of the phone, cached 60 s.

### 4.8 Bynix links (`/admin/bynix`)

"Account-opening links, clicks and sign-ups."

- **Your Bynix link** card: everyone below you sees this link when asked to open an account. Sub-admins can Add, Edit, Reset.
- **Tab: Account links:** Name, Link in use (Own link, Set by admin, From the sub-admin above, From admin, No link), Clicks, Sign-ups. Full admin can Edit link, Override, Remove override.
- **Tab: Tracking links:** choose a partner and Create links. This makes a page link and a Bynix link (overall and per channel), a bot start link per bot, and channel invite links (the bot needs "Invite users"). Columns: Partner / channel, Type, Link (copy), Clicks (unique on hover), Joins, Registrations. 60 per hour. CSV export is available from the API.

**Which link wins:** the nearest one up the team tree (an admin override beats the sub-admin's own; deactivated sub-admins are skipped), and finally the admin's Settings link. A link must be `https`, on the same domain or a subdomain of the Settings link, and at most 500 characters.

### 4.9 Team (`/admin/users`, full admin)

"Sub-admins manage their own partners. Traders only push AI broadcasts."

- **Header:** Refresh, Add sub-admin, Add trader.
- **Totals:** Partners (active), Leads, Leads in 30 days, Revenue, Partner share. Revenue shows `—` without the Sales CRM.
- **Created by tree:** nodes Sub-admin, Admin, Open sign-up, Removed. Each expands to partners (Partner, Created, Leads, Revenue, Share, revenue link).
- **Sub-admin actions:** Edit, Reset password, Delete. Delete is blocked while they have partners or sub-admins under them.
- **Traders card:** active badge, last sign-in; Edit, Reset password, Delete.
- **Form:** name\*, email\*, phone, Reports to (sub-admins; loops prevented), password (8+), Active.

### 4.10 Settings (`/admin/settings`, full admin)

#### Section: Default Landing Page & Webinar

Applies to the root page and is the default for new partners.

| Field | Notes |
|---|---|
| Brand / Academy Name\* | |
| Trust Line Tag | |
| Hero Headline\*, Hero Subheadline\* | |
| Telegram and WhatsApp community links | Shown to a visitor only after they submit the form |
| Root Page Brand Colour | Hex, with Reset |
| Logo | PNG, JPG, SVG, WebP, up to 2 MB |
| Root page layout | "Use original" or "Shuffle page" |
| Default Mentor / Speaker Name, Default Mentor Bio | |
| Default Zoom Link | Optional |
| Mandatory Risk Disclaimer | |

#### Section: Partner Onboarding & Telegram

| Field | Notes |
|---|---|
| Bynix Club sign-up link | `https` |
| Club account API URL (POST) and secret | Without the URL, partners cannot open a club account |
| App links: Android, iOS, Web | Buttons shown after the account opens; empty ones are hidden |
| Verify phone number, Verify email | One-time codes via otp.com |
| otp.com API key and API base | |
| Names to replace with the partner's name | Up to 20, 2–80 characters; the default mentor name is always replaced |

#### Section: Administrator Password

Current password, new password (8+), confirm.

---

## 5. Sub-admin view

Everything is limited to the sub-admin's own tree.

| Page | What differs from the admin |
|---|---|
| Dashboard (`/admin/overview`) | Only the Growth view: same filters, tiles, charts, scheduled messages |
| Messages | "Send as written" only; no AI mode, AI broadcasts or delivery log. Channels tab has own bot, views account, connect and share link, and a list of own channels with partner assignment and Disconnect for team-managed ones. No company bot setup |
| Analytics | Summary, Channels (default), Partners |
| My Partners | No "Created via" filter, no Delete, no Business share. Login and status can be edited. Revenue page masks phone and email |
| Bynix links | Edits only their own link; no override |
| My Tree (`/admin/team`) | Same totals and tree (open by default), plus Change password (current one required) |
| Not available | Leads, webhooks, Payments, Settings, Team, AutoDM |

---

## 6. Trader view

| Page | Contents |
|---|---|
| Messages → New message | AI rewrite and Promote Broker only |
| Messages → History | AI broadcasts, AI delivery log (including delete from channels) |
| Messages → Channels | Read-only channel table |
| Analytics | Summary, plus a Channels table (Channel, Followers, Growth, Posts, Views, Average views) |

Traders have no settings page and cannot change their own password; an admin resets it.

---

## 7. Partner portal

### 7.1 Becoming a partner (`/`, `/partner/join`)

Four steps.

| Step | Fields |
|---|---|
| 1. Account | Your or brand name, email (becomes the login ID), password (8+), official phone |
| 2. Telegram | "Create my channel instantly" or paste a channel link (required); WhatsApp group link |
| 3. Page | Page link (live check), tagline, about you, logo or profile picture (2 MB), brand colour |
| 4. Design | Page type, page theme (auto / light / dark), preview card |

"Create my channel instantly" makes a channel on the company's Telegram account with the bot added. On finish the partner is signed in and sent to the portal. There is a hidden bot trap field.

### 7.2 Sign-in

- **`/partner/login`:** login ID and password, "Become a partner" link. Inactive partners are refused.
- **`/partner/change-password`:** forced when the account was given a default password. The new one must differ.

### 7.3 Dashboard (`/partner/portal`)

In order from the top.

1. **Welcome header** with rotating tips.
2. **Your public link:** Copy, Open. ("Shuffle layout" is switched off.)
3. **Become admin of your channel** (only for an instant channel not yet claimed): join with a one-person invite, then "make me admin"; if the account can't be identified, pick it from the member list.
4. **Getting started** checklist (below). Disappears when complete.
5. **Approval banner:** "N Telegram messages are waiting for your approval".
6. **Leads**
   - Tiles: Total leads, Today, Last 7 days, Paying customers (% of leads).
   - Leads over time: 7D / 30D / 90D / All; Total or By status.
   - "Leads by status" (New, Contacted, Joined, Not interested), or, before any status is set, "Lead conversion & profile": Paying customers vs Registered leads, declared capital, experience, top states.
7. **Earnings**
   - Tiles: Revenue from your leads (payments and customers), Revenue per lead, Business share %, Your share.
   - Earnings & share trend.
   - A notice replaces these if the revenue database is unavailable.
8. **Recent leads** (6): Name, Phone (masked), Email (masked), Status, Date.

Lead numbers are cached 20 s and refreshed when a new lead arrives.

#### Getting started checklist

| Step | Done when | What the partner does |
|---|---|---|
| 1. Contact | Phone and email saved (and verified if required) | Enter them, confirm codes |
| 2. Telegram | Landing page channel connected and matching the page link | "Connect Telegram channel". Shows what the team handles and what the partner does |
| 3. Bynix | Account confirmed | "Create Bynix account", then paste the referral code or link, or add it later |
| 4. Club | Club API answered success | "Open club account"; then account ID, sign-in phone and app buttons |
| 5. Leads | A lead arrived, or the partner pressed Done | Content ideas, share the link |

Steps can be skipped and revisited. "Done" requires steps 1–4.

### 7.4 My Leads (`/partner/portal/leads`)

- **Columns:** Name, Phone (masked), Email (masked), Country, State, Experience, Status, Revenue, Date.
- **Search:** by name only, so masked details cannot be worked out.
- **Filters:** Status, State, Experience, Payment (Paid / Not paid), Captured date range.
- **Sort:** name, country, state, experience, status, date.
- **Export Data:** CSV with the same filters, still masked, up to 20,000 rows.
- 25 per page by default, up to 100.
- Partners cannot change a lead's status, add notes or delete.

### 7.5 Revenue (`/partner/portal/revenue`)

Same layout as the admin revenue page (4.5), with "Your share" and contacts masked on the server: 4 tiles, trend, By product, By customer with payment history.

### 7.6 Telegram (`/partner/portal/telegram`)

| Section | Contents |
|---|---|
| Telegram channels → Landing page channel | Must match the page's link; badges (Landing page channel, Group (old), Connected), date, posts count, last post; Connect, Disconnect; wrong-channel warning |
| Telegram channels → Other channels | Add another channel |
| Telegram channels → Disconnected | Collapsed list with reasons |
| Message style | Preset or custom (300 characters), Save style |
| Preview your style | Test text up to 4,000 characters; never saved or sent; 10 per hour |
| Auto-approve future previews | On: every message posts automatically. Off: messages marked for review wait |
| Waiting for approval | Channel, status, time left, photos/videos, preview, original and style; **Approve & post**, **Approve & auto-approve future**, **Regenerate**, **Reject**, **Retry send** |
| History | Last 60 deliveries: Channel, Message, Status, Date; search |

Unapproved messages expire after 24 hours. Statuses: Generating, Waiting for you, Sending, Sent, Rejected, Failed, Expired, Deleted.

### 7.7 Settings (`/partner/portal/account`)

| Section | Contents |
|---|---|
| Contact details | Phone and email, with one-time code if required. A change also updates the club login; if that fails, nothing is saved |
| Bynix referral | Code or link |
| Login ID | Read only |
| Change password | Current and new (8+) |

### 7.8 My Page (`/partner/portal/my-page`), switched off

`PARTNER_PAGE_EDITING = false` in [lib/partner-features.ts](../lib/partner-features.ts). The page and its APIs answer 404. If turned on it holds: Profile & Copy (name, tagline, about, intro video); Testimonials (6); Community Links, Socials & Branding (Telegram, WhatsApp, social links, logo, colour); and the section layout controls.

---

## 8. AutoDM, partner side

Visible only when the admin's master switch is on and the partner is in the allowed group. Otherwise these pages are 404.

### 8.1 Overview (`/autodm`)

1. Banners: mock mode; sending paused by admin.
2. Notices, with "Mark as read".
3. "How AutoDM works": professional accounts only; replies only to people who interact first; one private reply per comment within 7 days, DMs within 24 hours.
4. Connect Instagram / Connect Facebook Page; link to Automations.
5. Account cards: picture, @name, platform, status (Connected, Reconnect needed, Disabled by admin, Error), expiry warning, last error, active automation count, Disconnect.

### 8.2 Automations (`/autodm/automations`)

Each card: name, status (active, paused, draft, error), trigger, account, keywords and match type, pause reason, counts (Triggered, Sent, Failed, Skipped); Activate or Pause, Edit, Delete.

### 8.3 New / Edit automation

| Step | Fields |
|---|---|
| 1. Account | Name (80), account (fixed after creation) |
| 2. Trigger | Comment on a post/reel, Story reply, Story mention, DM keyword, Default DM reply |
| 3. Post (comment only) | All posts, or one post or reel |
| 4. Keywords (comment and DM keyword) | Contains / exact / any; up to 20; case sensitive |
| 5. Message | DM text (900 characters, 600 with buttons), `{{username}}`, up to 3 https buttons, up to 5 public comment replies, ask for email, once per person, start and end, live preview |
| 6. Review | Summary; **Save & check**, **Save as draft**, **Save & activate** |

### 8.4 Leads, Conversations, Analytics

| Page | Data |
|---|---|
| `/autodm/leads` | Instagram user, Email, Source, Automation, Account, Captured; search; filters Email and date; Export CSV |
| `/autodm/conversations` | List (50) with "24h window open / closed"; read-only message thread; search by username |
| `/autodm/analytics` | 7 / 30 / 90 days; tiles Sent, Failed, Skipped, Replies received, Link clicks, Leads; messages per day chart; table by automation |

### 8.5 Result screens

`/autodm/connected` (Create automation) and `/autodm/error` (reason, Try again).

---

## 9. Public side

### 9.1 Root page (`/`)

Partner Program page with the sign-up form in the hero and "Already a partner? Sign in". Sections: navigation, hero and form, topics, highlights, who it is for, what you get, before and after, how it works, outcomes, earnings offer, getting started, FAQ, final call to action, footer. Logo, brand colour and "Shuffle page" come from Settings.

### 9.2 Partner page (`/<slug>`)

- Built from the partner's saved style, section variants, order, colour and content.
- **Full** shows every section; **Minimal** shows only navigation, hero with form, and footer.
- Inactive or unknown slug: not found. Reserved words cannot be slugs.
- Cached up to 120 s.

**Lead form fields:** name, WhatsApp number with country code, email, trading capital, age (18–80), profession, country, state, trading experience.

| List | Options |
|---|---|
| Capital | Up to ₹1,00,000 · ₹1L–₹5L · ₹5L–₹10L · ₹10L+ · Just starting / not yet |
| Profession | Student · Salaried · Business · Self-employed · Homemaker · Retired · Other |
| Experience | Beginner · Intermediate · Above intermediate |

**After submit:** a confirmation with Telegram and WhatsApp buttons (the partner's links, else the site defaults).

**Duplicate rule (by phone):** a person stays with the first partner whose form they filled. A repeat updates their details and counts a duplicate; another partner's page does not take them over. Direct sign-ups never block a partner.

### 9.3 Link redirects

- `/go/<code>` counts the visit and redirects (to `/` if unknown).
- `/autodm/r/<token>` counts an AutoDM link click and redirects.

### 9.4 Legal pages

`/privacy`, `/terms`, `/contact`, `/data-deletion`, and `/autodm/data-deletion-status/<code>` (received or completed). `/partners` and `/partners/join` are retired redirects.

---

## 10. Telegram bot

Runs inside the site; Telegram posts to `/bot/webhook` with a secret header. Sub-admin bots use `/bot/hook/<id>`.

| Situation | What happens |
|---|---|
| Partner or staff press Connect | Bot opens with a one-time or lasting token and an "Add to my channel" button |
| Bot made channel admin with "Post messages" | Channel is matched to the open request and connected |
| Bot removed or loses rights | Channel is marked disconnected |
| `/stop` | No more messages to that person |
| Stranger adds it to a group | It explains, and leaves after 10 minutes if not linked |
| `/start <token>` in a group (group admin) | Older group connection |

**Owner menu** (only the `OWNER_ID` account): send any message, pick groups, preview AI variations, send. Commands: `/groups`, `/check`, `/status`, `/styles`, `/setstyles`, `/resetstyles`, `/cancel`.

Bot routes: `health`, `status` and `setup` (admin only), `cron`.

---

## 11. Integrations and background jobs

### 11.1 IB Experts CRM

All need `Authorization: Bearer <IB_INTEGRATION_SECRET>`.

| Route | Purpose |
|---|---|
| `GET /api/integrations/ib/subadmins` | Active sub-admins |
| `POST /api/integrations/ib/partners` | Create a partner (safe to repeat by `externalRef`); returns a random password once |
| `GET`, `PATCH /api/integrations/ib/partners/[id]` | Read or update name, slug, channel, socials, active, sub-admin |
| `POST /api/integrations/ib/partners/check-slug` | Availability and a suggestion |
| `POST`, `GET /api/integrations/ib/onboarding` | Full setup of a converted lead, and its state |

**Onboarding steps:** channel (theirs or a new one), page and login (existing ones reused, never reset), invite link for staff to send, then the person is made channel admin once they join. It returns a ready-to-send message with page, login ID, password and channel link.

### 11.2 Other services

| Service | Used for |
|---|---|
| Sales CRM database (`SALES_DB_URI`) | Revenue, read only: successful payments and verified, non-refunded purchase webhooks, counted once per transaction |
| Club account API | `open_club_account` and `update_club_account` POSTs; success only on `{ success: true }` |
| otp.com | Phone and email codes |
| Meta Graph API | AutoDM; webhook `/api/webhooks/meta`, deauthorise and data-deletion callbacks |
| Gemini | Message rewrites |
| Cloudinary | Uploaded images |
| Telegram Bot API and MTProto | Posting; channel creation, views and statistics |
| Bynix API | Planned only; today it is a redirect link |

**Inbound lead webhook** `POST /api/webhooks/leads/[id]`: secret by header, bearer, body or query; name and phone required; 120 per minute; duplicates keep the original owner.

### 11.3 Background jobs

| Job | How often |
|---|---|
| Send due scheduled messages | every 20 s (production server) |
| Channel statistics snapshots | every 10 min |
| Promote joined IB leads to channel admin | every 5 min |
| `/api/telegram/cron` | external scheduler: expire previews, detect connections, send, sync, resume stuck rewrites |
| `/bot/cron` | leave unlinked groups, check the webhook |
| `/api/autodm/cron` | job queue, token refresh, retention |

The last three need `CRON_SECRET`.

---

## 12. Stored data

| Area | Collections and contents |
|---|---|
| People | **AdminUser** (email, password hash, role, active, phone, Bynix link and override, creator, last sign-in) · **Partner** (identity, contact and verification, channel links, page design and content, share %, login, Bynix and club state, creator) |
| Leads | **Lead** (form answers, partner attribution, source, UTM, device, IP, status, notes, duplicates) · **LeadWebhook** |
| Telegram | **TelegramGroup**, **ConnectToken**, **ConnectLink**, **ChannelReservation**, **Broadcast**, **Delivery**, **TelegramMessage**, **MessageRecipient**, **TelegramSubscriber**, **ManagedBot**, **BotPace**, **MediaFile** |
| Statistics | **TelegramSession**, **ChannelDay**, **ChannelPost**, **PostDay**, **ChannelMember** |
| Tracking | **TrackingLink**, **LinkClick**, **BynixSignup** |
| Site | **SiteSettings**, **RevenueRule**, **RateLimit**, **ContactOtp**, **Onboarding** |
| Bot | chats, config, sends, processed updates |
| AutoDM | accounts, automations, runs, jobs, webhook events, conversations, messages, leads, link clicks, notifications, settings, audit |

---

## 13. End-to-end flows

**A visitor becomes a lead**
Partner page → form → `/api/leads` (rate limit, bot trap, validation, duplicate rule, tracking source) → Lead saved → join buttons shown → visible in admin Leads and the partner's My Leads.

**A partner gets set up**
Sign-up (or admin, bulk, IB) → contact details → connect channel → open Bynix → open club account → share link.

**An AI broadcast**
Compose → one delivery per channel → rewritten in the partner's style → posted automatically, or waits up to 24 h for approval → log, statistics, optional delete.

**A scheduled "as written" message**
Compose → audience → schedule → scheduler sends to each recipient with tags filled → History shows results → retry failed.

**Revenue**
Lead phone → matched in the Sales CRM → first-partner rule → revenue rules → partner share → Partners, Payments, revenue pages, partner portal.

**AutoDM**
Meta event → webhook → matched automation → checks (switches, account, daily cap, once per person, time window) → reply sent → lead, conversation and counts recorded.

---

## 14. Settings, configuration and limits

### 14.1 Admin settings

See [4.10](#410-settings-adminsettings-full-admin) and the revenue rules in [4.7](#47-payments-adminpayments-full-admin). The data model also holds FAQs, a Meta Pixel ID and a Google Analytics ID, which have no screen.

### 14.2 Server settings (names only)

| Group | Names |
|---|---|
| Core | `MONGODB_URI`, `REDIS_URL`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`, `APP_ENCRYPTION_KEY` |
| Revenue | `SALES_DB_URI` |
| Uploads | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Telegram | `BOT_TOKEN`, `OWNER_ID`, `GEMINI_API_KEY`, `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, `TELEGRAM_CHANNEL_ACCOUNT`, `TELEGRAM_SIGNUP_CHANNELS_PER_DAY`, `TELEGRAM_SIGNUP_CHANNEL_PUBLIC` |
| Meta | `META_APP_ID`, `META_APP_SECRET`, `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN` |
| Integrations | `IB_INTEGRATION_SECRET`, `BYNIX_API_URL`, `BYNIX_API_KEY` |

### 14.3 AutoDM switches and limits

| Setting | Default |
|---|---|
| Master switch | off |
| Instagram / Facebook | on / off |
| Allow new connections, process Meta events, outbound sending | on |
| Comment, story, DM keyword triggers | on |
| Public comment replies, lead capture, analytics page | on |
| Human Agent tag (7-day window) | off |
| Who can use it | all (or admins only, or an allow list) |
| Max accounts per user | 3 |
| Max active automations per account | 20 |
| Daily DM cap per account | 1,000 |
| Raw payload retention | 30 days |
| Message text retention | 180 days |

### 14.4 Rate limits

| Action | Limit |
|---|---|
| Lead form | 10 per minute per IP |
| Partner sign-up | 5 per hour per IP |
| Page link check | 60 per minute per IP |
| Public logo upload | 10 per hour per IP |
| Instant channel | 3 per IP, 2 per email, 20 total per day |
| Contact codes | 10 per hour; 6 wrong tries per code |
| Bynix / club / channel admin | 20 / 10 / 20 per hour |
| Telegram connect / regenerate / preview | 20 / 30 / 10 per hour |
| AI broadcasts, tracking link creation | 60 per hour |
| Lead webhook | 120 per minute |
| AutoDM partner API / connect | 240 / 10 per minute |

---

## 15. Problems and gaps found while reading

Nothing was changed. These come from reading the code and have not been reproduced in a running app.

### 15.1 Security

| # | Finding | Where |
|---|---|---|
| S1 | IB-onboarded partners get the password `Firstname@123` with their email as the login. They must change it on first sign-in, but whoever signs in first is the one who sets the new password | [lib/ib-onboarding.ts:44](../lib/ib-onboarding.ts) |
| S2 | After the super admin changes the password in Settings, the old `ADMIN_PASSWORD` server value still signs in, because a mismatch falls through to it | [lib/admin-auth.ts](../lib/admin-auth.ts), `authenticateAdmin` |
| S3 | A full admin can set a new password without giving the current one | [app/api/admin/change-password/route.ts](../app/api/admin/change-password/route.ts) |
| S4 | The settings API sends the club API secret and otp.com key to the full admin's browser | [app/api/admin/settings/route.ts](../app/api/admin/settings/route.ts) |

### 15.2 Broken or confusing behaviour

| # | Finding | Where |
|---|---|---|
| F1 | The dashboard checklist and Telegram page link to "My Page", which is switched off (404). A partner with a missing or wrong channel link (bulk add or IB) cannot fix it in the portal; an admin has to edit the partner | [OnboardingCard.tsx](../app/partner/portal/OnboardingCard.tsx), [TelegramClient.tsx](../app/partner/portal/telegram/TelegramClient.tsx) |
| F2 | Sub-admins see "View leads" in a partner's menu, but Leads is closed to them, so it sends them to their dashboard | [app/admin/partners/page.tsx:754](../app/admin/partners/page.tsx) |
| F3 | AutoDM Leads, Conversations and Analytics have no menu or in-page link; they are reachable only by typing the address | [components/partner/PartnerShell.tsx](../components/partner/PartnerShell.tsx), [autodm/ui/Overview.tsx](../autodm/ui/Overview.tsx) |
| F4 | Payments lists a phone shared by several partners under each of them, so totals there can be higher than the partner revenue pages, which credit only the first partner | [lib/partner-payments.ts](../lib/partner-payments.ts) |
| F5 | "Today" on the admin Leads tab and the partner dashboard follows the server's clock, while other screens use India time | [app/partner/portal/page.tsx](../app/partner/portal/page.tsx), `/api/admin/stats` |
| F6 | With a date range chosen, Top Partners percentages are still divided by the all-time lead total | [app/api/admin/stats/route.ts](../app/api/admin/stats/route.ts) |
| F7 | The Contact page gives no email, phone or form. The data deletion page sends people there, and it says partners can reach the team from the portal, which has no such screen | [app/contact/page.tsx](../app/contact/page.tsx) |

### 15.3 Missing features

- No "forgot password" for anyone. Staff passwords are reset on Team, partner passwords on Partners.
- Traders cannot change their own password.
- No screen to create another full admin.
- FAQs, Meta Pixel and Google Analytics settings have no screen.
- Partners cannot update lead status or contact leads from the portal (contacts are masked). This looks intentional.

### 15.4 Code health

- One test fails: "rejects cross-origin partner section requests with 403" ([__tests__/section-controls.test.ts:112](../__tests__/section-controls.test.ts)). The last run was 479 of 480 passing. From the code, the route returns 404 before the origin check because page editing is switched off.
- Retired files remain under `app/partners/`.
