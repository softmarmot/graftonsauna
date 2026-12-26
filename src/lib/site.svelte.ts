// Single place for business details, prices and the booking integration.
//
// Square is the source of truth. These values are a snapshot of Square (Dec 2026) so the
// pages render complete without JavaScript and if Square can't be reached. In the browser,
// loadSquare() (src/lib/square.ts) fetches the live values through the booking server and
// updates these objects; everything that reads them re-renders.

export const site = $state({
  name: 'Grafton Sauna',
  wordmark: 'GRAFTON',
  phone: '(216) 704-8163',
  phoneHref: 'tel:+12167048163',
  email: 'graftonsauna@gmail.com',
  address: ['35740 Royalton Rd', 'Grafton, OH 44044'],
  // What Google Maps searches for: "lat,lng" or a street address.
  mapQuery: '41.3149946,-82.0161569',
  mapZoom: 14,
  // Footer credit. TODO: confirm the developer's site URL.
  credit: { name: 'softmarmot', url: 'https://github.com/softmarmot' },
  // Empty hides the icon. Square's location profile has none set yet.
  instagram: '',
  facebook: '',
  // Days run Monday (0) to Sunday (6); times are 24-hour "HH:MM". Shown in each language
  // by hoursText() in src/lib/i18n.
  hours: [
    { from: 0, to: 0, periods: [] as { open: string; close: string }[] },
    { from: 1, to: 6, periods: [{ open: '13:00', close: '23:00' }] },
  ],
});

// The "Private sauna" service in Square: lengths and prices, the "Extra guests" and
// "Hot jacuzzi" add-ons, and the service description (English, from Square; other
// languages show their own text, see serviceDescription in src/lib/i18n).
export const pricing = $state({
  lengths: [
    { hours: 2, price: 250 },
    { hours: 3, price: 350 },
    { hours: 4, price: 400 },
    { hours: 5, price: 450 },
    { hours: 6, price: 500 },
  ],
  includedGuests: 8,
  maxGuests: 12,
  extraGuest: 50,
  jacuzzi: 50,
  description:
    'Private use of the whole room. The price covers up to 8 people; extra guests are $50 each, up to 12 in total. Electric heater, bucket shower, optional hot jacuzzi. Bring a swimsuit and towel. The whole booked time is yours: we clean the room after you leave. Please cancel or move your booking at least 24 hours before.',
});

// ---------------------------------------------------------------------------
// Booking (Square Appointments)
//
// bookingUrl:      Square online booking site link
//                  (Square Dashboard > Appointments > Online booking > Booking site),
//                  looks like https://book.squareup.com/appointments/.../services
//                  Until it is set, every "Book" button scrolls to the booking section.
// widgetScriptSrc: the src from Square's "Add a booking widget to your website" code,
//                  looks like https://app.squareup.com/appointments/buyer/widget/.../....js
//                  Leave empty to show the placeholder slot.
// giftCardUrl:     Square eGift card order page. Empty hides the gift card buttons.
// ---------------------------------------------------------------------------
// serviceUrl:      link straight to one service on the booking site, so guests skip the
//                  "pick a service" step (open the service on the booking site and copy
//                  the address bar; use the booking SITE link from Online Booking >
//                  Channels, not the widget's, so add-ons show). When set, the booking section embeds this page
//                  instead of the widget script. Update it if the service is re-created.
const bookingApi = ((import.meta.env.VITE_BOOKING_API_URL as string | undefined) ?? '').trim();

export const booking = {
  // Our own booking form, backed by the booking server in worker/ (a Cloudflare Worker
  // that talks to Square's API). Set at build time from VITE_BOOKING_API_URL:
  //   "/"                          the site is served by the Worker itself (Cloudflare)
  //   https://….workers.dev        the site is hosted somewhere else
  //   empty                        no form; "Book" buttons link out to Square's booking page
  form: !!bookingApi,
  apiUrl: bookingApi === '/' ? '' : bookingApi.replace(/\/$/, ''),
  // Empty on purpose: embedded in an iframe, Square's booking site opens a new tab at
  // "Add" and loses the guest's picks (browsers keep embedded storage separate). So the
  // site links out to bookingUrl instead, where the whole flow runs in one tab.
  serviceUrl: '',
  bookingUrl: 'https://book.squareup.com/appointments/gisxcigv9vzwpx/location/L5GBCZMNTZNNY/services/HFV67QQECTOKYZ7TDC7U5I6B',
  // Empty on purpose: Square's "Advanced widget" hides the booking add-ons (extra
  // guests, jacuzzi). Was: https://app.squareup.com/appointments/buyer/widget/9901f7s64kzf3t/L5GBCZMNTZNNY.js
  widgetScriptSrc: '',
  // No gift cards at launch: leave empty to hide every "Buy a gift card" button.
  giftCardUrl: '',
};

/** Google Maps embed (no API key needed) and directions link, built from site.mapQuery. */
export const mapEmbedUrl = () => `https://maps.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&z=${site.mapZoom}&output=embed`;
export const mapUrl = () => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.mapQuery)}`;

/**
 * Background photo for the fixed-background "ritual" band on the home page.
 * Hot-linked from Unsplash (Unsplash License: free to use, credit appreciated).
 * Replace with a photo of the real sauna, e.g. asset('images/ritual.jpg').
 * If it fails to load, the local placeholder static/images/parallax-sauna.jpg shows.
 */
export const ritualPhoto = {
  url: 'https://images.unsplash.com/photo-1757940556610-a114be4733bf?auto=format&fit=crop&w=2400&q=80',
  credit: 'Auroom Wellness / Unsplash',
  creditUrl: 'https://unsplash.com/photos/interior-of-a-modern-wooden-sauna-with-heated-stones-Yr27GeesjZU',
};

// Hero background video (free Pexels clip). To swap it, change the URLs below
// or point them at your own file in static/videos/ (e.g. asset('videos/hero.mp4')).
// Sources are tried in order: light files first, the large original last.
export const heroVideo = {
  sources: [
    'https://videos.pexels.com/video-files/5976354/5976354-sd_1024_540_24fps.mp4',
    'https://videos.pexels.com/video-files/5976354/5976354-hd_1366_720_24fps.mp4',
    'https://videos.pexels.com/video-files/5976354/5976354-uhd_2732_1440_24fps.mp4',
  ],
  poster: 'https://images.pexels.com/videos/5976354/baltic-sea-bath-bathe-bathing-5976354.jpeg?auto=compress&w=1920&dpr=1',
  credit: 'Yaroslav Shuraev / Pexels',
  creditUrl: 'https://www.pexels.com/video/a-sauna-with-a-sea-view-5976354/',
};

/**
 * Where "Book" buttons go. With the Square widget embedded, they scroll to the on-page
 * booking section (it is in the layout, so every page has it). Without the widget they
 * open Square's booking page, and with neither they still scroll to the placeholder.
 */
export const bookHref = booking.form || booking.serviceUrl || booking.widgetScriptSrc ? '#book' : booking.bookingUrl || '#book';

/** Link attributes for "Book" buttons: Square's page opens in a new tab so the site stays open. */
export const bookAttrs: Record<string, string> = bookHref.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {};

// Labels are in each language's texts (src/lib/i18n), under nav.
export const nav = [
  { href: '/', key: 'home' },
  { href: '/about', key: 'about' },
  { href: '/services', key: 'services' },
  { href: '/menu', key: 'menu' },
  { href: '/faq', key: 'faq' },
  { href: '/contact', key: 'contact' },
] as const;
