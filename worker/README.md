# Cloudflare: website + booking server

One Cloudflare Worker serves both:
- the website: SvelteKit's static build in `build/`
- the booking server: `/api/*` and `/oauth/*`, which talk to Square

GitHub deploys it with `.github/workflows/deploy-cloudflare.yml` on every push to `main`.
It runs on Cloudflare's free plan.

## One-time setup

1. **Cloudflare.**
   - Open **Workers & Pages** once and pick a `workers.dev` subdomain.
   - Copy the **Account ID**.
   - Go to **My Profile > API Tokens > Create Token** and use the **Edit Cloudflare Workers** template. In its zone policy, pick your domain.
2. **GitHub.** Go to **Settings > Secrets and variables > Actions**.
   - Add the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
   - Run **Deploy to Cloudflare** from the Actions tab.
   - The site is now at `https://grafton-sauna-booking.<subdomain>.workers.dev`.
3. **Square.** At developer.squareup.com, open **Apps** and create an app (any name).
   - Switch to **Production**.
   - Copy the **Application ID** from the Credentials page.
   - On the OAuth page, copy the **Application secret**.
   - Also on the OAuth page, set the **Redirect URL** to `https://<site address>/oauth/callback`.
   - Add the GitHub secrets `SQUARE_APP_ID` and `SQUARE_APP_SECRET`, then run **Deploy to Cloudflare** again.
4. **Connect Square.** Open `https://<site address>/oauth/start`, sign in to Square and click **Allow**.
   You only need to do this once; the Worker renews access by itself. Connect again whenever a new version asks for more Square permissions (the business details on the site need "merchant profile read").
   - Until you do this, the form tells guests to call or links them to Square's booking page.
5. **Your domain** (optional). Add the repository variable `SITE_DOMAIN` = `graftonsauna.com` and deploy again.
   - The site is then also served on `graftonsauna.com` and `www.graftonsauna.com`.
   - Change the Square Redirect URL to `https://graftonsauna.com/oauth/callback` and connect Square again.

## Prepayment

With `PREPAYMENT = "full"` in `wrangler.toml` (the default), guests pay the whole total by card in the booking form.
Square's own "Require full prepayment" setting only covers Square's booking page; bookings made through the API skip it, so the Worker takes the payment itself.

- The form shows Square's card field (Web Payments SDK). The card number goes straight to Square and never touches this Worker.
- The Worker holds the total on the card, creates the booking, then charges the card. If the booking fails, the hold is released, so nobody pays without a booking.
- The payment shows in Square under **Payments & invoices > Transactions**, with the guest as the customer. The booking's note says "Paid online when booking". Square can't link the payment to the appointment through the API, so the appointment itself won't show a paid badge.
- **Refunds are manual**: Square won't refund automatically when a booking is cancelled. Refund from the transaction in the Dashboard.
- Square charges 2.9% + 30¢ per online card payment (US).
- **After this change, connect Square again** (step 4): the Worker needs the new "payments write" permission. Until then the form tells guests to call or book on Square's page.
- **Apple Pay and Google Pay** show above the card field when the guest's browser offers them. Google Pay needs no setup. Apple Pay shows only in Safari on Apple devices, and only after the domain is registered:
  1. In the Square Developer Console, open your app, switch to **Production** and open **Apple Pay**.
  2. Download the domain verification file. Save it as `static/.well-known/apple-developer-merchantid-domain-association` (no file extension) and deploy.
  3. Back in **Apple Pay**, click **Add domain** and add `graftonsauna.com`, then do the same for `www.graftonsauna.com`.
- Set `PREPAYMENT = "none"` to go back to paying at the visit.

## Settings

Prices for extra guests and the jacuzzi come from the add-ons on the Square service
when the Worker can find them. Otherwise they come from `wrangler.toml` (`[vars]`).
That file also holds the location, the service, the time zone and the sites allowed to call the Worker.

## Tests

`npm test` (Node 22, no install needed) runs the Worker against a fake Square.

## Waiver

Every booking needs the guest to tick "I agree" under the waiver (text in `src/lib/i18n/*.ts`,
version in `src/lib/waiver.ts`). The Worker refuses bookings without it, then:

- writes `WAIVER AGREED online (version 2026-12-27) on Dec 27, 2026, 1:05 AM EST, for the whole group`
  into the booking's note, so staff see it on the appointment in Square;
- keeps a fuller record in KV for 3 years under `waiver:<Square booking id>` (name, phone, email,
  time, version, IP and browser). Look one up with
  `npx wrangler kv key get --binding TOKENS "waiver:<booking id>" --remote`.

When the waiver's wording changes, change `waiverVersion` too.
