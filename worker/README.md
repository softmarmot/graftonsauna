# Booking server

A small Cloudflare Worker that sits between the website's booking form and Square.
It keeps the Square key off the website, finds free times, and creates bookings.
It runs on Cloudflare's free plan.

## One-time setup

1. **Cloudflare.** Create a free account at dash.cloudflare.com.
   - Open **Workers & Pages** once and pick a `workers.dev` subdomain.
   - Copy the **Account ID** from that page.
   - Go to **My Profile > API Tokens > Create Token**, use the **Edit Cloudflare Workers** template, and copy the token.
2. **Square.** At developer.squareup.com, open **Apps** and create an app (any name).
   - Switch to **Production**.
   - Copy the **Application ID** from the Credentials page.
   - On the OAuth page, copy the **Application secret**.
   - Also on the OAuth page, set the **Redirect URL** to `https://grafton-sauna-booking.<subdomain>.workers.dev/oauth/callback`.
3. **GitHub.** Go to the repository's **Settings > Secrets and variables > Actions**.
   - Add these secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `SQUARE_APP_ID`, `SQUARE_APP_SECRET`.
   - On the **Variables** tab, add `BOOKING_API_URL` = `https://grafton-sauna-booking.<subdomain>.workers.dev`.
4. Run the **Deploy booking server** workflow (Actions tab), then run **Deploy to GitHub Pages**.
5. Open `https://grafton-sauna-booking.<subdomain>.workers.dev/oauth/start`, sign in to Square and click **Allow**.
   You only need to do this once; the Worker renews access by itself.

Until `BOOKING_API_URL` is set, the site keeps linking to Square's booking page.

## Settings

Prices for extra guests and the jacuzzi come from the add-ons on the Square service
when the Worker can find them. Otherwise they come from `wrangler.toml` (`[vars]`).
That file also holds the location, the service, the time zone and the sites allowed to call the Worker.

## Tests

`npm test` runs the Worker against a fake Square, using Node 22. No install is needed.
