# Crafton Sauna (demo)

Demo website for the Grafton Sauna client. The name **Crafton Sauna**, the phone
number, email, address, prices and testimonials are all placeholders.
Photos are styled placeholder blocks with a caption describing the shot that
belongs there.

The look and page structure are inspired by kelospa.com. All text and artwork here are original.

## Stack

- **SvelteKit** (Svelte 5) with `@sveltejs/adapter-static`. Every page is pre-rendered to plain HTML in `build/`.
- No backend. Booking, payments, reminders and gift cards come from **Square** (Appointments + eGift cards).
- Plain CSS: global tokens in `src/app.css`, with component styles scoped inside each `.svelte` file.

## Pages

| Route | Contents |
| --- | --- |
| `/` | Hero, session pricing cards, sauna intro, what's included, the ritual, hours + location, testimonials |
| `/about` | Story, the tradition, philosophy, private hire, testimonials |
| `/services` | Session cards, long-form service descriptions, gift cards |
| `/menu` | Home-cooked dishes and festive platters (made to order), how to order |
| `/faq` | Accordion of common questions |
| `/contact` | Phone / email / address cards, hours, map slot |

Every page ends with the booking section (`#book`).

## Where to change things

- **Business details, hours, prices, map location:** come from Square. The browser loads them live through the booking server (`src/lib/square.ts`); `src/lib/site.svelte.ts` holds the snapshot shown before that loads, plus nav and booking links
- **All page texts (sessions, menu dishes, FAQ, testimonials, booking form):** `src/lib/i18n/en.ts`, with the same texts in Ukrainian (`uk.ts`, pages under `/uk`) and Russian (`ru.ts`, under `/ru`). Change a text in all three files.
- **Colours and fonts:** `src/app.css` (`:root` tokens)
- **Logo (concept #1, roof + steam):** `src/lib/components/Logo.svelte`
- **Photos:** pass `src={asset("images/...")}` (from `$app/paths`) to `<Photo>` and put the files in `static/images/`

## Booking (Square Appointments)

All three settings live in `booking` in `src/lib/site.svelte.ts`:

1. `bookingUrl`: the Square online booking site link (Square Dashboard → Appointments → Online booking).
   Once it is set, every "Book" button opens Square. Until then the buttons scroll to the on-page booking section.
2. `widgetScriptSrc`: the `src` from Square's "add a booking widget to your website" code
   (`https://app.squareup.com/appointments/buyer/widget/.../....js`). Once it is set, the placeholder becomes the live booking flow.
3. `giftCardUrl`: the Square eGift card order page.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # type check
npm run build    # static site in build/
```

## Deploy

### Cloudflare (current)

`.github/workflows/deploy-cloudflare.yml` builds the site and deploys it on every push to `main`. You can also run it by hand from the Actions tab.
It deploys the site together with the booking server (`worker/`) as one Cloudflare Worker.
The site is live at https://graftonsauna.com, https://www.graftonsauna.com and `https://grafton-sauna-booking.graftonsauna.workers.dev`.
See `worker/README.md` for the one-time setup (secrets, Square app, connecting Square).

Internal links use `resolve('/route')` from `$app/paths`, and files in `static/` use `asset('file')` (no leading slash).
This keeps the site working if it is ever served under a sub-path again: set `BASE_PATH`, e.g. `BASE_PATH=/sub npm run build`.

### Before launch

Remove the `noindex` meta in `src/app.html`, the `Disallow: /` in `static/robots.txt`, and the demo banner in `src/routes/+layout.svelte`.
