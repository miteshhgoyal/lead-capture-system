# FCL panel audit

Every panel page for every role: what it holds, what it does, what was wrong, and what changed.

- **Date:** 1 January 2027, branch `feat/partner-landing-and-panels`.
- **How it was checked:** code reading, plus a production build against a throwaway local database with 150 partners, 30,000 leads, about 3,300 payments, 110 channels and 4,400 deliveries. Production and live data were never touched.
- **Field-by-field lists** of every tab are in [docs/PANELS_REPORT.md](docs/PANELS_REPORT.md). Open decisions are in [QUESTIONS.md](QUESTIONS.md).

## 1. Problems found and fixed

| # | Problem | Cause | Fix |
|---|---|---|---|
| 1 | **Partner "My leads" could show the wrong rows.** With "Contacted" chosen, "Joined" leads were listed (reproduced) | Two requests raced and the slower, older one won | [LeadsClient.tsx:82](app/partner/portal/leads/LeadsClient.tsx) uses the shared loader, which drops old answers. Errors now show with a retry button |
| 2 | **Revenue depended on who opened Partners first.** After a sub-admin, the admin saw Rs 1,41,64,391 instead of Rs 1,50,74,391 (reproduced) | One shared cache entry was built from the first viewer's own partners | [partner-revenue.ts:278](lib/partner-revenue.ts) always builds it from all partners |
| 3 | **Partners and Payments took about 7 s** on a database with network delay | About 140 Sales lookups ran one after another | Larger batches, six at a time: [partner-revenue.ts:43](lib/partner-revenue.ts) |
| 4 | **The Partners list was 2.2 MB** | Every partner's full page design was sent | Designs are left out ([route.ts:21](app/api/admin/partners/route.ts)); the Design tab loads the one it needs |
| 5 | **The partner Revenue page was 1.4 MB** | Every customer and payment was sent at once | 25 customers per page: [PartnerRevenueView.tsx:25](components/revenue/PartnerRevenueView.tsx) |
| 6 | Payments of a phone number shared by two partners were added twice in the Payments totals | Totals ignored who brought the person first | Counted once, for the first partner; the other row says "Not counted": [partner-payments.ts:380](lib/partner-payments.ts) |
| 7 | "Today", date filters and charts followed the server's clock | Dates were cut in the server's time zone | Whole Indian days everywhere: [app-time.ts:32](lib/app-time.ts) |
| 8 | An invalid date in the Leads filter caused an error page | No check | Ignored: [admin-leads.ts:53](lib/admin-leads.ts) |
| 9 | Top Partners percentages were wrong for a chosen period | Divided by the all-time total | Divided by that period's leads: [stats/route.ts](app/api/admin/stats/route.ts) |
| 10 | If the revenue rules failed to load, the switches looked off and Save could overwrite the real rules | The failure was silent | Error with retry, and no Save until the rules are loaded: [RevenueRulesCard.tsx](app/admin/payments/RevenueRulesCard.tsx) |
| 11 | Failed actions on Leads and Partners said nothing | The server's answer was not checked | The reason is shown and the old value stays: [LeadsList.tsx](app/admin/leads/LeadsList.tsx), [partners/page.tsx](app/admin/partners/page.tsx) |
| 12 | Selected leads stayed selected on another page or filter, so a bulk action could hit rows no longer on screen | The selection was never cleared | Cleared on every change; bulk delete asks first and names the count |
| 13 | Typing in Leads search sent a request per letter | No pause | One request after typing stops: [use-debounced.ts](lib/use-debounced.ts) |
| 14 | The Leads export could carry spreadsheet formulas typed into the public form | Cells were not neutralised | [leads/export/route.ts](app/api/admin/leads/export/route.ts) |
| 15 | The Telegram summary was recalculated on every visit, and went blank on each period change | No cache | Cached 60 s ([analytics/route.ts:12](app/api/admin/telegram/analytics/route.ts)); old numbers stay, dimmed, until the new ones arrive |
| 16 | After sign-out, the next partner in the same tab could briefly see cached data | The cache was kept | Cleared in [PartnerShell.tsx](components/partner/PartnerShell.tsx) |
| 17 | A changed share % showed old amounts for up to a minute | Cached payments kept the old % | Dropped on save: [partners/[id]/route.ts](app/api/admin/partners/[id]/route.ts) |
| 18 | Sub-admins saw "View leads" and "all payments" links that are closed to them | Same menu for every role | Hidden for sub-admins |
| 19 | AutoDM Leads, Conversations and Analytics could only be opened by typing the address | No link anywhere | Links on the AutoDM page: [Overview.tsx](autodm/ui/Overview.tsx) |
| 20 | Four automated tests failed | Three compared a footer year saved in 2026; one expected a check that ran second | All tests pass |

## 2. Performance before and after

Milliseconds as "first load / repeat load". Measured with 40 ms added to every database trip, like a remote database. Size is the first response.

| Role | Screen | Before | After | KB before | KB after |
|---|---|--:|--:|--:|--:|
| admin | Dashboard | 193 / 4 | 130 / 7 | 3.1 | 3.1 |
| admin | Leads | 84 / 66 | 95 / 79 | 11.9 | 11.9 |
| admin | Leads export | 219 / 196 | 215 / 220 | 1,417.1 | 1,174.4 |
| admin | Partners | 7279 / 17 | 388 / 6 | 2,268.6 | 231.3 |
| admin | Payments | 6882 / 12 | 1456 / 7 | 24 | 23.8 |
| admin | Team | 190 / 62 | 202 / 63 | 35 | 35 |
| admin | Growth overview | 651 / 2 | 649 / 4 | 3.3 | 3.3 |
| admin | Analytics: channels | 564 / 2 | 576 / 3 | 22.8 | 22.8 |
| admin | Analytics: partners | 590 / 2 | 550 / 2 | 21.3 | 21.3 |
| admin | Messages history | 125 / 126 | 128 / 125 | 6.9 | 6.9 |
| admin | AI broadcasts | 266 / 250 | 270 / 252 | 6.6 | 6.6 |
| admin | Channels and bots | 410 / 406 | 271 / 254 | 58.7 | 58.7 |
| admin | Analytics: summary | 636 / 658 | 662 / 2 | 20.9 | 20.9 |
| admin | Bynix links | 215 / 4 | 204 / 3 | 1.3 | 1.3 |
| admin | Settings | 4 / 2 | 6 / 2 | 2.5 | 2.5 |
| sub | Partners | 425 / 8 | 394 / 3 | 908.4 | 93.7 |
| sub | Growth overview | 425 / 2 | 442 / 2 | 2.8 | 2.8 |
| sub | My tree | 143 / 63 | 65 / 64 | 14.3 | 14.3 |
| trader | Analytics: summary | 729 / 681 | 722 / 2 | 20.9 | 20.9 |
| partner | Dashboard | 1102 / 78 | 553 / 88 | 114.7 | 116.5 |
| partner | My leads (page) | 13 / 8 | 14 / 8 | 54.8 | 56.5 |
| partner | My leads (data) | 880 / 63 | 423 / 63 | 7.3 | 7.3 |
| partner | Revenue | 154 / 150 | 102 / 94 | 1,411.8 | 234.1 |
| partner | Telegram | 220 / 204 | 218 / 208 | 41.5 | 43.2 |
| partner | Settings | 9 / 5 | 12 / 7 | 43.1 | 44.8 |

- **Large gains:** Partners (7.3 s to 0.4 s), Payments (6.9 s to 1.5 s), partner Dashboard (1.1 s to 0.6 s), My leads (0.9 s to 0.4 s), Analytics summary on repeat visits (0.7 s to almost nothing).
- **Unchanged:** the other screens. Differences of a few milliseconds there are noise.
- **Not measured:** production itself. Real numbers depend on its database and server.

## 3. Admin

| Page | Content and functions | Problems and changes |
|---|---|---|
| Dashboard `/admin`, Leads tab | 7D / 30D / 90D / All; tiles; leads over time; top partners; breakdowns by capital, profession, country, state, experience | 7, 9. Chart dates read "3 Dec", not "12-03" |
| Dashboard, Growth and Telegram tab | Period and owner filters; 12 tiles compared with the previous period; two charts; next scheduled messages | Charts stay inside their card on phones |
| Messages: New message | Send as written or AI rewrite, files, recipients, schedule, confirmation | No problem found |
| Messages: Calendar | Month grid, filters, message drawer | No problem found |
| Messages: History | Messages, AI broadcasts, AI delivery log; retry, cancel, delete, export | Times now always in India time |
| Messages: Channels and bots | Bots, views account, connect link, channel table, disconnect | Channel list reads in parallel (410 to 271 ms) |
| Analytics: Summary, Channels, Partners | Audience, views, reactions, quality score, comparison of up to 4 partners | 15. Charts stay inside their card on phones |
| AutoDM | Feature switches, readiness, accounts, logs, limits, danger zone | No problem found |
| Partners | Tiles, table, filters, sort, bulk add, five-tab editor, reset password, regenerate, delete | 2, 3, 4, 11. Phones gained search, filters and paging (before: all partners in one list) |
| Partner revenue `/admin/partners/[id]/revenue` | Tiles, trend, by product, by customer | 5 |
| Leads: All leads | Search, 9 filters, bulk status and delete, notes, export | 7, 8, 11, 12, 13, 14 |
| Leads: Webhooks | Create, pause and delete lead webhooks | Date shown in India time |
| Payments | Revenue rules, totals, filters, refresh, export | 3, 6, 10. Rules fold into one line, so payments come first. Refresh reports a Sales database failure. Export has a "Counts for this partner" column |
| Bynix links | Account links, tracking links | No problem found |
| Team `/admin/users` | Sub-admins, traders, tree, reset, delete | Dates in India time |
| Settings | Landing defaults, onboarding, password | Security notes 8 to 10 in QUESTIONS.md |

## 4. Sub-admin

Everything is limited to their own tree ([admin-scope.ts](lib/admin-scope.ts)); checked by asking for another admin's partner, which was refused.

| Page | Content and functions | Problems and changes |
|---|---|---|
| Dashboard `/admin/overview` | Same as the admin's Growth tab, own tree | Charts fit on phones |
| Messages | "As written" only, own users | No problem found |
| Analytics | Channels and Partners tabs | No problem found |
| My partners | Same as Partners; cannot set the share or delete | 2, 4, 18 |
| Partner revenue | Contacts masked | 5, 18 |
| Bynix links | Own link and tree | No problem found |
| My tree `/admin/team` | Totals, tree, change password | Errors now show with a retry |

## 5. Trader

| Page | Content and functions | Problems and changes |
|---|---|---|
| Messages | AI broadcasts, their history, channels read-only | No problem found |
| Analytics | Summary only | 15 |

Traders cannot change their own password (QUESTIONS.md, 12).

## 6. Partner

| Page | Content and functions | Problems and changes |
|---|---|---|
| Dashboard `/partner/portal` | Public link, setup steps, lead and revenue tiles, trends, recent leads | 7. Three database counts fewer. "Last 7 days" now means 7 days, not 8 |
| My leads | Search, filters, sort, export; contacts masked | 1. Names and numbers stay on one line |
| Revenue | Tiles, trend, by product, by customer with each payment | 5 |
| Telegram | Channels, approvals, style, preview, disconnect | India time |
| Settings | Contact, Bynix code, password | No problem found |
| My Page | Off for everyone (`lib/partner-features.ts:6`) | See section 7 |
| AutoDM | Only when the admin turns it on | 19 |

## 7. Does the portal do what the Partner page says?

| Claim | Result |
|---|---|
| Every lead, with filters and export | Yes |
| Leads matched to real payments: who, what, when | Yes |
| Trend for 7, 30, 90 days and all time | Yes |
| Phone numbers partly hidden | Yes, done on the server ([leads/route.ts:48](app/api/partner/leads/route.ts)) |
| The first partner keeps the person | Yes ([partner-revenue.ts:201](lib/partner-revenue.ts)) |
| Leads are offered the partner's own Telegram after signing up | Yes, tested with a real sign-up |
| Preview the voice before saving; disconnect the bot any time | Both are there. Not run against live Telegram or the AI |
| Change your page any time | **Only through your team.** Editing in the portal is switched off |
| Your share % is in the portal | **Shows "Not set yet"** until an admin sets it; new partners start at 0% |

## 8. Combining pages

Nothing was merged. Earlier work already joined the duplicates into tabs (Webhooks in Leads, channels in Messages). Dashboard "Growth" and Analytics overlap slightly but answer different questions: the whole business against single channels. All old addresses still work.

## 9. Not changed, for your decision

Security items, forgotten passwords and the empty Contact page are in [QUESTIONS.md](QUESTIONS.md).
