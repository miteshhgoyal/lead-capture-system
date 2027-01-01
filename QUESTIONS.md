# Questions for the owner

Nothing here was guessed on the site. Each item says what is shown today.

## Partner Program page (`/`)

1. **Share %.** New partners start at 0% and the portal says "Not set yet. Contact the admin." (`lib/models/Partner.ts:253`, `app/partner/portal/page.tsx:255`). What is the standard share, and who agrees it? The calculator uses your example of 20%.
2. **Payouts.** When are partners paid, how, and is there a minimum? The page gives no dates or methods.
3. **Page changes.** The page says partners can change their page any time. Editing in the portal is switched off (`lib/partner-features.ts:6`), so only your team can do it. Whom does a partner contact, or should editing be switched on?
4. **Contact details.** `/contact` shows your email, phone and company address once you fill them in under Admin > Settings > Public contact details. Until then it shows only the Telegram and WhatsApp links from Settings. Which details should be public?
5. **Analytics.** The page sends events (join click, text copied, calculator used) only when Google Analytics or Meta Pixel is loaded, and nothing on the site loads them. Do you have IDs to add?
6. **Refund policy.** There is no refund page, because the rules are not written down anywhere. What are they (time limit, method, exceptions)? The legal pages also need a check by your lawyer, including the company name, governing law and how long class sign-ups are kept.

## Security decisions

7. **First password.** Partners created through the IB CRM get `Firstname@123` (`lib/ib-onboarding.ts:65`). Anyone who knows the email could sign in first. Replace it with a random password or a set-password link?
8. **Old admin password.** After the admin password is changed in Settings, the server's `ADMIN_PASSWORD` still works (`lib/admin-auth.ts:169`). Close it once a database password exists? It is also your way back in if you forget the new one.
9. **Changing the admin password** does not require the current one for full admins (`app/api/admin/change-password/route.ts:36`). Require it?
10. **API keys in Settings** are sent to the admin's browser in full (`lib/settings.ts:37`, `lib/settings.ts:43`). Show only the last 4 characters?
11. **Package updates.** Next.js is upgraded to 16.5.3. `pnpm audit --prod` still lists 12 known issues: 11 in Mongoose and the MongoDB driver (1 critical, 4 high, 6 moderate) and 1 moderate in `semver`, inside Next.js. Upgrade Mongoose too?

## Panels

12. **Forgotten passwords.** Nobody can reset their own; staff and partners must ask an admin. Traders cannot change theirs at all. Add a reset by email?
13. **Shared phone numbers.** Payments now counts such a payment once, for the partner who brought the person first, as the revenue pages already did. The Payments total can therefore be lower than before. Is that the rule you want?
