// Single place for business details and the booking integration.
// Everything here is DEMO data. Swap in the real values before launch.

export const site = {
  name: 'Crafton Sauna',
  wordmark: 'CRAFTON',
  tagline: 'Hot sauna, cold water, good company.',
  phone: '(555) 014-2290',
  phoneHref: 'tel:+15550142290',
  email: 'hello@craftonsauna.example',
  address: ['18 Millbrook Lane', 'Crafton, ST 00000'],
  // Map + directions. `mapQuery` is what Google Maps searches for: a street
  // address or "lat,lng". Placeholder until the real location is known.
  mapQuery: 'Grafton, MA',
  mapZoom: 14,
  // Footer credit. TODO: confirm the developer's site URL.
  credit: { name: 'softmarmot', url: 'https://github.com/softmarmot' },
  instagram: '#',
  facebook: '#',
  hours: [
    { days: 'Monday', time: 'Closed' },
    { days: 'Tue – Thu', time: '10:00 am – 9:00 pm' },
    { days: 'Fri – Sat', time: '9:00 am – 10:00 pm' },
    { days: 'Sunday', time: '9:00 am – 7:00 pm' },
  ],
};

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
  //   https://….workers.dev        the site is elsewhere (GitHub Pages: repository variable BOOKING_API_URL)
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
export const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&z=${site.mapZoom}&output=embed`;
export const mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.mapQuery)}`;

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

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/services', label: 'Services' },
  { href: '/menu', label: 'Menu' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
] as const;
