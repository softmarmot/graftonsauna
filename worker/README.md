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
   You only need to do this once; the Worker renews access by itself.
   - Until you do this, the form tells guests to call or links them to Square's booking page.
5. **Your domain** (optional). Add the repository variable `SITE_DOMAIN` = `graftonsauna.com` and deploy again.
   - The site is then also served on `graftonsauna.com` and `www.graftonsauna.com`.
   - Change the Square Redirect URL to `https://graftonsauna.com/oauth/callback` and connect Square again.

## The GitHub Pages copy

`deploy.yml` still publishes the site to GitHub Pages. It shows the booking form only when the
repository variable `BOOKING_API_URL` points to the Worker; otherwise its Book buttons link to Square.
Once the domain works, GitHub Pages can be turned off.

## Settings

Prices for extra guests and the jacuzzi come from the add-ons on the Square service
when the Worker can find them. Otherwise they come from `wrangler.toml` (`[vars]`).
That file also holds the location, the service, the time zone and the sites allowed to call the Worker.

## Tests

`npm test` (Node 22, no install needed) runs the Worker against a fake Square.
