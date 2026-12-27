/**
 * Grafton Sauna booking server (Cloudflare Worker).
 *
 * The website's booking form talks to this Worker. The Worker holds the Square key
 * and talks to Square's Bookings API, so the key never reaches the browser.
 *
 * Routes:
 *   GET  /api/service                         lengths, prices, add-on prices, description
 *   GET  /api/business                        name, address, phone, email, hours (Square location)
 *   GET  /api/availability?variation=&month=  free start times for one length, one month
 *   POST /api/book                            create the customer (if new) and the booking
 *   GET  /oauth/start                         one-time "Connect Square" link for the owner
 *   GET  /oauth/callback                      Square sends the owner back here
 *   GET  /health                              is Square connected?
 *   anything else                             the website itself (build/, via the ASSETS binding)
 *
 * Why OAuth and not a personal access token: on Square Appointments Free only
 * "buyer-level" bookings can be created, and Square treats any token that holds
 * APPOINTMENTS_ALL_WRITE (a personal access token holds every scope) as seller-level,
 * which fails with 403. So the owner connects once with the small set of scopes below.
 *
 * Prepayment (PREPAYMENT = "full"): Square's "Require full prepayment" setting only applies
 * to Square's own booking page; bookings made through the API skip it (Square's API has
 * no field that links a payment to a booking, Dec 2026). So the Worker takes the payment
 * itself: the form turns the card into a one-time token with Square's Web Payments SDK,
 * the Worker authorizes the full total (not charged yet), creates the booking, and only
 * then captures the payment. If the booking fails the authorization is voided, so a guest
 * is never charged without a booking.
 *
 * Add-ons: Square's documented API (Nov 2026) has no field for booking add-ons
 * (modifiers). The Worker sends them in the undocumented `modifier_ids` field anyway and
 * falls back to booking without it if Square refuses; either way the extras and the full
 * total are written into the booking's customer note.
 */

export interface Env {
	TOKENS: KVNamespace;
	/** The website's files (build/), when the Worker also serves the site. */
	ASSETS?: { fetch(req: Request): Promise<Response> };
	SQUARE_APP_ID: string;
	SQUARE_APP_SECRET: string;
	SQUARE_LOCATION_ID: string;
	SQUARE_SERVICE_ID: string;
	TIMEZONE: string;
	ALLOWED_ORIGINS: string;
	EXTRA_GUEST_CENTS: string;
	MAX_EXTRA_GUESTS: string;
	INCLUDED_GUESTS: string;
	JACUZZI_CENTS: string;
	/**
	 * "full": guests must pay the whole total online when they book.
	 * "choice": guests pick "Pay now by card" (the default) or "Pay at the sauna".
	 * Anything else: everyone pays at the visit.
	 */
	PREPAYMENT?: string;
	/** Bookings one connection (IP) may make per hour. Default 10. */
	MAX_BOOKINGS_PER_HOUR?: string;
	/** Refused cards one connection may try per hour before it's blocked. Default 5. */
	MAX_REFUSED_CARDS_PER_HOUR?: string;
	/** Optional, for tests: defaults to https://connect.squareup.com */
	SQUARE_BASE?: string;
}

/** Minimal KV type so the file needs no Cloudflare type package. */
export interface KVNamespace {
	get(key: string): Promise<string | null>;
	put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
	delete(key: string): Promise<void>;
}

const SQUARE_VERSION = '2025-01-23';
const SCOPES = [
	'APPOINTMENTS_READ',
	'APPOINTMENTS_WRITE',
	'APPOINTMENTS_BUSINESS_SETTINGS_READ',
	'CUSTOMERS_READ',
	'CUSTOMERS_WRITE',
	'ITEMS_READ',
	// Business name, address, phone, email, hours and description for the website.
	'MERCHANT_PROFILE_READ',
	// Taking the prepayment when a guest books (PREPAYMENT = "full").
	'PAYMENTS_WRITE',
];

type Json = Record<string, any>;

class SquareError extends Error {
	status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

class HttpError extends Error {
	status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

export default {
	async fetch(req: Request, env: Env): Promise<Response> {
		const url = new URL(req.url);
		const cors = corsHeaders(req, env);
		if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
		try {
			let res: Response;
			if (url.pathname === '/api/service' && req.method === 'GET') res = json(await getService(env));
			else if (url.pathname === '/api/business' && req.method === 'GET') res = json(await getBusiness(env));
			else if (url.pathname === '/api/availability' && req.method === 'GET') res = json(await getAvailability(env, url));
			else if (url.pathname === '/api/book' && req.method === 'POST') res = json(await book(env, req));
			else if (url.pathname === '/oauth/start') return oauthStart(env, url);
			else if (url.pathname === '/oauth/callback') return oauthCallback(env, url);
			else if (url.pathname === '/health') res = json({ connected: !!(await env.TOKENS.get('oauth')) });
			else if (env.ASSETS && !url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
			else res = json({ error: 'Not found' }, 404);
			for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
			return res;
		} catch (e) {
			const status = e instanceof HttpError ? e.status : 500;
			const message = e instanceof HttpError ? e.message : 'Something went wrong. Please call us to book.';
			if (!(e instanceof HttpError)) console.error(e);
			return json({ error: message }, status, cors);
		}
	},
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface Variation {
	id: string;
	version: number;
	name: string;
	minutes: number;
	priceCents: number;
	currency: string;
}

/** Booking add-ons (Square "modifiers") found on the service, if any. */
export interface AddOns {
	/** extra guest count -> modifier id, from a modifier list whose name mentions "guest" */
	guests: Record<number, string>;
	jacuzzi?: string;
	extraGuestCents?: number;
	jacuzziCents?: number;
}

interface Catalog {
	name: string;
	description: string;
	variations: Variation[];
	addOns: AddOns;
}

async function loadCatalog(env: Env): Promise<Catalog> {
	const cached = await cacheGet('catalog');
	if (cached) return cached;
	const data = await square(env, 'GET', `/v2/catalog/object/${env.SQUARE_SERVICE_ID}?include_related_objects=true`);
	const item = data.object;
	if (!item || item.type !== 'ITEM') throw new Error('Square service not found');
	const variations: Variation[] = (item.item_data?.variations ?? [])
		.filter((v: Json) => !v.is_deleted && v.item_variation_data?.available_for_booking !== false)
		.map((v: Json) => ({
			id: v.id,
			version: v.version,
			name: v.item_variation_data?.name ?? '',
			minutes: Math.round((v.item_variation_data?.service_duration ?? 0) / 60000),
			priceCents: v.item_variation_data?.price_money?.amount ?? 0,
			currency: v.item_variation_data?.price_money?.currency ?? 'USD',
		}))
		.sort((a: Variation, b: Variation) => a.minutes - b.minutes);

	const addOns: AddOns = { guests: {} };
	const listIds = new Set((item.item_data?.modifier_list_info ?? []).map((i: Json) => i.modifier_list_id));
	for (const obj of data.related_objects ?? []) {
		if (obj.type !== 'MODIFIER_LIST' || (listIds.size && !listIds.has(obj.id))) continue;
		const listName = obj.modifier_list_data?.name ?? '';
		for (const m of obj.modifier_list_data?.modifiers ?? []) {
			const name: string = m.modifier_data?.name ?? '';
			const cents: number | undefined = m.modifier_data?.price_money?.amount;
			if (/jacuzzi|hot tub/i.test(name) || /jacuzzi|hot tub/i.test(listName)) {
				addOns.jacuzzi ??= m.id;
				addOns.jacuzziCents ??= cents;
			} else if (/guest/i.test(listName) || /guest/i.test(name)) {
				const n = Number(name.match(/\d+/)?.[0]);
				if (n > 0) {
					addOns.guests[n] = m.id;
					if (n === 1) addOns.extraGuestCents = cents;
				}
			}
		}
	}
	const catalog: Catalog = {
		name: item.item_data?.name ?? '',
		description: item.item_data?.description_plaintext ?? item.item_data?.description ?? '',
		variations,
		addOns,
	};
	await cachePut('catalog', catalog, 300);
	return catalog;
}

async function loadVariations(env: Env): Promise<Variation[]> {
	return (await loadCatalog(env)).variations;
}

/** Prices: Square's add-on prices when found on the service, else the Worker settings. */
async function prices(env: Env) {
	const { addOns } = await loadCatalog(env);
	return {
		extraGuestCents: addOns.extraGuestCents ?? num(env.EXTRA_GUEST_CENTS, 5000),
		jacuzziCents: addOns.jacuzziCents ?? num(env.JACUZZI_CENTS, 5000),
	};
}

type PayMode = 'full' | 'choice' | 'none';
function payMode(env: Env): PayMode {
	const m = env.PREPAYMENT?.trim().toLowerCase();
	return m === 'full' || m === 'choice' ? m : 'none';
}

/** The OAuth connection was made before payments were added, so it can't take payments yet. */
async function canTakePayments(env: Env) {
	const tok = JSON.parse((await env.TOKENS.get('oauth')) ?? '{}');
	return Array.isArray(tok.scopes) && tok.scopes.includes('PAYMENTS_WRITE');
}

const RECONNECT = 'Online booking is being updated. Please call us to book.';

async function getService(env: Env) {
	const { name, description } = await loadCatalog(env);
	const mode = payMode(env);
	const payment =
		mode === 'none'
			? { mode }
			: {
					mode,
					// Both are public: Square's Web Payments SDK runs in the browser with them.
					appId: env.SQUARE_APP_ID,
					locationId: env.SQUARE_LOCATION_ID,
					// false until the owner reconnects Square with the payments permission.
					ready: await canTakePayments(env),
				};
	return {
		name,
		description,
		timezone: env.TIMEZONE,
		includedGuests: num(env.INCLUDED_GUESTS, 8),
		maxExtraGuests: num(env.MAX_EXTRA_GUESTS, 4),
		...(await prices(env)),
		payment,
		variations: (await loadVariations(env)).map(({ version, ...v }) => v),
	};
}

export interface Business {
	name: string;
	phone: string;
	email: string;
	address: string[];
	/** For maps: "lat,lng" when Square has coordinates, else the address. */
	mapQuery: string;
	timezone: string;
	/**
	 * Weekly hours, one entry per day Monday..Sunday; empty list = closed. Taken from the
	 * bookable hours (what guests can actually book) when Square has free times in the next
	 * 4 weeks, else from the location's business hours.
	 */
	hours: { day: string; open: string; close: string }[][];
	description: string;
	website: string;
	instagram: string;
	facebook: string;
}

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

/** The Square location's public details, for the website. */
async function getBusiness(env: Env): Promise<Business> {
	const cached = await cacheGet('business');
	if (cached) return cached;
	const { location: l } = await square(env, 'GET', `/v2/locations/${env.SQUARE_LOCATION_ID}`);
	const a = l.address ?? {};
	const cityLine = [a.locality, [a.administrative_district_level_1, a.postal_code].filter(Boolean).join(' ')].filter(Boolean).join(', ');
	const hours = DAYS.map((day) =>
		(l.business_hours?.periods ?? [])
			.filter((p: Json) => p.day_of_week === day)
			.map((p: Json) => ({ day, open: String(p.start_local_time).slice(0, 5), close: String(p.end_local_time).slice(0, 5) }))
			.sort((x: Json, y: Json) => x.open.localeCompare(y.open)),
	);
	const business: Business = {
		name: l.business_name || l.name || '',
		phone: l.phone_number ?? '',
		email: l.business_email ?? '',
		address: [[a.address_line_1, a.address_line_2].filter(Boolean).join(', '), cityLine].filter(Boolean),
		mapQuery: l.coordinates ? `${l.coordinates.latitude},${l.coordinates.longitude}` : [a.address_line_1, cityLine].filter(Boolean).join(', '),
		timezone: l.timezone ?? env.TIMEZONE,
		hours,
		description: l.description ?? '',
		website: l.website_url ?? '',
		instagram: l.instagram_username ? `https://instagram.com/${l.instagram_username}` : '',
		facebook: l.facebook_url ?? '',
	};
	const bookable = await bookableHours(env).catch((e) => (console.warn('bookable hours failed', e), null));
	if (bookable?.some((d) => d.length)) business.hours = bookable;
	await cachePut('business', business, 300);
	return business;
}

const WEEKDAY: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/**
 * Opening hours as guests can book them. Square's API can't read the team member's
 * "Bookable hours", so this asks for the free start times of the shortest session over the
 * next 4 weeks and, per weekday, takes the first start and the end of the last session.
 */
async function bookableHours(env: Env): Promise<Business['hours'] | null> {
	const shortest = (await loadVariations(env)).reduce<Variation | null>((a, v) => (!a || v.minutes < a.minutes ? v : a), null);
	if (!shortest) return null;
	const start = new Date(Date.now() + 60_000);
	const end = new Date(start.getTime() + 28 * 86400_000);
	const data = await square(env, 'POST', '/v2/bookings/availability/search', {
		query: {
			filter: {
				start_at_range: { start_at: start.toISOString(), end_at: end.toISOString() },
				location_id: env.SQUARE_LOCATION_ID,
				segment_filters: [{ service_variation_id: shortest.id }],
			},
		},
	});
	const fmt = new Intl.DateTimeFormat('en-US', { timeZone: env.TIMEZONE, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
	const minutes: { first: number; last: number }[] = DAYS.map(() => ({ first: Infinity, last: -Infinity }));
	for (const a of data.availabilities ?? []) {
		const parts = Object.fromEntries(fmt.formatToParts(new Date(a.start_at)).map((p) => [p.type, p.value]));
		const day = WEEKDAY[parts.weekday];
		if (day === undefined) continue;
		const m = Number(parts.hour) * 60 + Number(parts.minute);
		minutes[day].first = Math.min(minutes[day].first, m);
		minutes[day].last = Math.max(minutes[day].last, m);
	}
	const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
	return minutes.map((d, i) =>
		d.first === Infinity ? [] : [{ day: DAYS[i], open: hhmm(d.first), close: hhmm(d.last + shortest.minutes) }],
	);
}

/** Free start times for one length over one month (YYYY-MM), grouped by local date. */
async function getAvailability(env: Env, url: URL) {
	const variationId = url.searchParams.get('variation') ?? '';
	const month = url.searchParams.get('month') ?? '';
	if (!/^\d{4}-\d{2}$/.test(month)) throw new HttpError(400, 'Bad month');
	const variation = (await loadVariations(env)).find((v) => v.id === variationId);
	if (!variation) throw new HttpError(400, 'Unknown session length');

	const [y, m] = month.split('-').map(Number);
	const monthStart = zonedTimeToUtc(y, m, 1, env.TIMEZONE);
	const monthEnd = zonedTimeToUtc(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1, env.TIMEZONE);
	// Square wants the range to start in the future and to be at most 32 days long.
	const start = new Date(Math.max(monthStart.getTime(), Date.now() + 60_000));
	if (start >= monthEnd) return { month, days: {} };

	const cacheKey = `avail/${variationId}/${month}`;
	const cached = await cacheGet(cacheKey);
	if (cached) return cached;

	const data = await square(env, 'POST', '/v2/bookings/availability/search', {
		query: {
			filter: {
				start_at_range: { start_at: start.toISOString(), end_at: monthEnd.toISOString() },
				location_id: env.SQUARE_LOCATION_ID,
				segment_filters: [{ service_variation_id: variationId }],
			},
		},
	});
	const days: Record<string, string[]> = {};
	for (const a of data.availabilities ?? []) {
		const day = localDate(new Date(a.start_at), env.TIMEZONE);
		(days[day] ??= []).push(a.start_at);
	}
	for (const d of Object.values(days)) d.sort();
	const result = { month, days };
	// Short cache: enough to absorb clicking around the calendar, short enough to stay fresh.
	await cachePut(cacheKey, result, 60);
	return result;
}

interface BookingRequest {
	variationId: string;
	startAt: string;
	extraGuests: number;
	jacuzzi: boolean;
	givenName: string;
	familyName: string;
	phone: string;
	email: string;
	note: string;
	/** One-time card token from Square's Web Payments SDK, when prepayment is on. */
	sourceId?: string;
	/** With PREPAYMENT = "choice": the guest picked "Pay at the sauna". */
	payAtVisit?: boolean;
	/** The guest ticked "I agree" under the waiver. Required. */
	waiverAccepted?: boolean;
	/** Which waiver text they agreed to (src/lib/waiver.ts), e.g. "2026-12-27". */
	waiverVersion?: string;
	/** Honeypot: real people never fill it in. */
	website?: string;
}

async function book(env: Env, req: Request) {
	const body = (await req.json().catch(() => null)) as Partial<BookingRequest> | null;
	if (!body) throw new HttpError(400, 'Bad request');
	if (body.website) return { ok: true, bookingId: 'ignored' };

	const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
	// Limits per connection (IP), per hour. Only real outcomes count: mistakes in the form
	// (a missing name, a bad phone) don't, so testing the form doesn't lock anyone out.
	//  - bookings made: stops one person filling the calendar with "Pay at the sauna" bookings
	//  - cards refused: stops someone trying stolen card numbers one after another
	const booked = `rl:booked:${ip}`;
	const refused = `rl:card-refused:${ip}`;
	await rateCheck(env, booked, num(env.MAX_BOOKINGS_PER_HOUR, 10), 'Too many bookings from this connection. Please call us.');
	await rateCheck(env, refused, num(env.MAX_REFUSED_CARDS_PER_HOUR, 5), 'Too many card attempts from this connection. Please call us.');

	const variation = (await loadVariations(env)).find((v) => v.id === body.variationId);
	if (!variation) throw new HttpError(400, 'Please pick a session length.');
	const startAt = new Date(String(body.startAt ?? ''));
	if (isNaN(startAt.getTime()) || startAt.getTime() < Date.now()) throw new HttpError(400, 'Please pick a time.');

	const maxExtra = num(env.MAX_EXTRA_GUESTS, 4);
	const extraGuests = Math.trunc(Number(body.extraGuests ?? 0));
	if (!(extraGuests >= 0 && extraGuests <= maxExtra)) throw new HttpError(400, 'Too many guests.');
	const jacuzzi = body.jacuzzi === true;
	const givenName = clean(body.givenName, 60);
	const familyName = clean(body.familyName, 60);
	const email = clean(body.email, 120);
	const note = clean(body.note, 500);
	const phone = normalizePhone(String(body.phone ?? ''));
	if (!givenName) throw new HttpError(400, 'Please enter your name.');
	if (!phone) throw new HttpError(400, 'Please enter a valid phone number.');
	if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Please check your email address.');
	// The waiver is required (the form won't send without it, this stops anyone skipping it).
	const waiverVersion = clean(body.waiverVersion, 20);
	if (body.waiverAccepted !== true || !/^\d{4}-\d{2}-\d{2}$/.test(waiverVersion)) {
		throw new HttpError(400, 'Please read and agree to the waiver.');
	}
	const waiverAt = new Date();
	const mode = payMode(env);
	const canPay = mode !== 'none' && (await canTakePayments(env));
	if (mode === 'full' && !canPay) throw new HttpError(503, RECONNECT);
	// "choice" before Square is reconnected with payments: everyone pays at the visit.
	const payNow = mode === 'full' || (mode === 'choice' && canPay && body.payAtVisit !== true);
	const sourceId = String(body.sourceId ?? '');
	if (payNow && !sourceId) throw new HttpError(400, 'Please enter your card details.');

	// Find the free slot again: this also gives the team member Square picked for it.
	const slot = await findSlot(env, variation.id, startAt);
	if (!slot) throw new HttpError(409, 'Sorry, that time was just taken. Please pick another.');

	const customerId = await findOrCreateCustomer(env, { givenName, familyName, phone, email });

	const included = num(env.INCLUDED_GUESTS, 8);
	const p = await prices(env);
	const extraCents = extraGuests * p.extraGuestCents;
	const jacuzziCents = jacuzzi ? p.jacuzziCents : 0;
	const totalCents = variation.priceCents + extraCents + jacuzziCents;
	// Payment first, so it's the first thing anyone sees in Square. Square's own booking page and
	// emails can't know about our payment and will still say "Payment due at appointment".
	const customerNote = [
		payNow ? `PAID ONLINE: ${money(totalCents)} by card. Nothing to pay at the visit.` : `NOT PAID. Total to pay at the visit: ${money(totalCents)}`,
		// Shown in Square so staff can see the guest agreed. The full record is kept in KV.
		`WAIVER AGREED online (version ${waiverVersion}) on ${localDateTime(waiverAt, env.TIMEZONE)}, for the whole group`,
		extraGuests
			? `Guests: ${included + extraGuests} (${included} included + ${extraGuests} extra, ${money(extraCents)})`
			: `Guests: 1–${included} (included)`,
		`Hot jacuzzi: ${jacuzzi ? `yes, ${money(jacuzziCents)}` : 'no'}`,
		note ? `Note: ${note}` : '',
	]
		.filter(Boolean)
		.join('\n');

	const seg = slot.appointment_segments[0];
	const { addOns } = await loadCatalog(env);
	const modifierIds = [
		...(extraGuests ? [addOns.guests[extraGuests]] : []),
		...(jacuzzi ? [addOns.jacuzzi] : []),
	].filter(Boolean) as string[];
	const bookingBody = (withModifiers: boolean) => ({
		idempotency_key: crypto.randomUUID(),
		booking: {
			location_id: env.SQUARE_LOCATION_ID,
			start_at: slot.start_at,
			customer_id: customerId,
			customer_note: customerNote,
			appointment_segments: [
				{
					team_member_id: seg.team_member_id,
					service_variation_id: variation.id,
					service_variation_version: seg.service_variation_version ?? variation.version,
					duration_minutes: seg.duration_minutes ?? variation.minutes,
					// Not in Square's documented API (Nov 2026), but bookings made on Square's own
					// page carry it. Sent when the add-ons are found; the note above is the backup.
					...(withModifiers ? { modifier_ids: modifierIds } : {}),
				},
			],
		},
	});
	// Prepayment, step 1: authorize the full total on the card. Nothing is charged yet.
	const payment = payNow
		? await authorizePayment(env, {
				sourceId,
				cents: totalCents,
				currency: variation.currency,
				customerId,
				email,
				note: `${variation.name}, ${localDate(new Date(slot.start_at), env.TIMEZONE)} ${givenName} ${familyName}`.trim(),
			}).catch(async (e) => {
				if (e instanceof HttpError && e.status === 402) await rateBump(env, refused, 3600);
				throw e;
			})
		: null;

	let data: Json;
	try {
		try {
			data = await square(env, 'POST', '/v2/bookings', bookingBody(modifierIds.length > 0));
		} catch (e) {
			// If Square rejects the undocumented field, book without it (the note still has the add-ons).
			if (!(modifierIds.length && e instanceof SquareError && e.status === 400)) throw e;
			console.warn('Square rejected modifier_ids, booking without them:', e.message);
			data = await square(env, 'POST', '/v2/bookings', bookingBody(false));
		}
	} catch (e) {
		// No booking, so release the hold on the guest's card.
		if (payment) await cancelPayment(env, payment.id);
		throw e;
	}
	console.log('Booked', data.booking?.id, 'modifier_ids sent:', modifierIds, 'returned:', JSON.stringify(data.booking?.appointment_segments?.[0]?.modifier_ids ?? null));

	// Prepayment, step 2: the booking exists, so charge the card.
	let receiptUrl: string | undefined;
	if (payment) {
		try {
			const done = await square(env, 'POST', `/v2/payments/${payment.id}/complete`, {});
			receiptUrl = done.payment?.receipt_url;
		} catch (e) {
			console.error('Capturing the payment failed, cancelling booking', data.booking?.id, e);
			await square(env, 'POST', `/v2/bookings/${data.booking?.id}/cancel`, {
				idempotency_key: crypto.randomUUID(),
				booking_version: data.booking?.version ?? 0,
			}).catch((err) => console.error('Cancelling the unpaid booking failed', data.booking?.id, err));
			await cancelPayment(env, payment.id);
			throw new HttpError(402, 'The payment did not go through, so nothing was booked. Please try again or call us.');
		}
	}
	await rateBump(env, booked, 3600);
	// Proof of agreement, kept for 3 years: who, when, from where and which version.
	await env.TOKENS.put(
		`waiver:${data.booking?.id}`,
		JSON.stringify({
			bookingId: data.booking?.id,
			version: waiverVersion,
			agreedAt: waiverAt.toISOString(),
			name: `${givenName} ${familyName}`.trim(),
			phone,
			email,
			customerId,
			sessionStart: slot.start_at,
			ip,
			userAgent: req.headers.get('user-agent') ?? '',
		}),
		{ expirationTtl: 3 * 365 * 86400 },
	).catch((e) => console.error('Saving the waiver record failed', data.booking?.id, e));
	await cacheDelete(`avail/${variation.id}/${localDate(startAt, env.TIMEZONE).slice(0, 7)}`);
	return { ok: true, bookingId: data.booking?.id, startAt: slot.start_at, totalCents, paid: !!payment, receiptUrl };
}

/** Authorize (hold) the amount on the guest's card; capture it later with /complete. */
async function authorizePayment(
	env: Env,
	p: { sourceId: string; cents: number; currency: string; customerId: string; email: string; note: string },
): Promise<{ id: string }> {
	const data = await square(env, 'POST', '/v2/payments', {
		idempotency_key: crypto.randomUUID(),
		source_id: p.sourceId,
		amount_money: { amount: p.cents, currency: p.currency },
		autocomplete: false,
		// If the Worker never gets to capture it, Square voids the hold by itself.
		delay_duration: 'PT10M',
		delay_action: 'CANCEL',
		location_id: env.SQUARE_LOCATION_ID,
		customer_id: p.customerId,
		buyer_email_address: p.email || undefined,
		note: `Online booking: ${p.note}`.slice(0, 500),
	});
	if (!data.payment?.id) throw new Error('Square returned no payment');
	return { id: data.payment.id };
}

async function cancelPayment(env: Env, id: string) {
	await square(env, 'POST', `/v2/payments/${id}/cancel`, {}).catch((e) => console.error('Voiding payment failed', id, e));
}

/** Square's card error codes, in words a guest understands. */
const CARD_ERRORS: Record<string, string> = {
	CARD_DECLINED: 'Your card was declined.',
	GENERIC_DECLINE: 'Your card was declined.',
	INSUFFICIENT_FUNDS: 'Your card was declined for insufficient funds.',
	CVV_FAILURE: 'The security code (CVV) does not match.',
	ADDRESS_VERIFICATION_FAILURE: 'The ZIP code does not match your card.',
	INVALID_POSTAL_CODE: 'The ZIP code does not match your card.',
	CARD_EXPIRED: 'Your card has expired.',
	INVALID_EXPIRATION: 'Please check the expiry date.',
	INVALID_CARD: 'Please check your card number.',
	INVALID_ACCOUNT: 'Please check your card number.',
	CARD_NOT_SUPPORTED: 'This card is not accepted. Please use another one.',
	CARD_DECLINED_VERIFICATION_REQUIRED: 'Your bank needs to verify this payment. Please try again.',
	CARD_DECLINED_CALL_ISSUER: 'Your card was declined. Please call your bank or use another card.',
	TRANSACTION_LIMIT: 'This amount is over your card limit.',
	PAN_FAILURE: 'Please check your card number.',
	EXPIRATION_FAILURE: 'Please check the expiry date.',
	INVALID_PIN: 'Your card was declined.',
	VOICE_FAILURE: 'Your card was declined. Please call your bank or use another card.',
}

async function findSlot(env: Env, variationId: string, startAt: Date): Promise<Json | null> {
	const data = await square(env, 'POST', '/v2/bookings/availability/search', {
		query: {
			filter: {
				start_at_range: {
					start_at: new Date(startAt.getTime() - 60_000).toISOString(),
					// Square needs at least a 24-hour range.
					end_at: new Date(startAt.getTime() + 24 * 3600_000).toISOString(),
				},
				location_id: env.SQUARE_LOCATION_ID,
				segment_filters: [{ service_variation_id: variationId }],
			},
		},
	});
	return (data.availabilities ?? []).find((a: Json) => new Date(a.start_at).getTime() === startAt.getTime()) ?? null;
}

async function findOrCreateCustomer(
	env: Env,
	c: { givenName: string; familyName: string; phone: string; email: string },
): Promise<string> {
	const found = await square(env, 'POST', '/v2/customers/search', {
		query: { filter: { phone_number: { exact: c.phone } } },
		limit: 1,
	});
	if (found.customers?.[0]?.id) return found.customers[0].id;
	const created = await square(env, 'POST', '/v2/customers', {
		idempotency_key: crypto.randomUUID(),
		given_name: c.givenName,
		family_name: c.familyName || undefined,
		phone_number: c.phone,
		email_address: c.email || undefined,
	});
	return created.customer.id;
}

// ---------------------------------------------------------------------------
// OAuth: the owner connects Square once
// ---------------------------------------------------------------------------

function base(env: Env) {
	return env.SQUARE_BASE || 'https://connect.squareup.com';
}

async function oauthStart(env: Env, url: URL): Promise<Response> {
	const state = crypto.randomUUID();
	await env.TOKENS.put(`oauth-state:${state}`, '1', { expirationTtl: 900 });
	const auth = new URL('/oauth2/authorize', base(env));
	auth.searchParams.set('client_id', env.SQUARE_APP_ID);
	auth.searchParams.set('scope', SCOPES.join(' '));
	auth.searchParams.set('session', 'false');
	auth.searchParams.set('state', state);
	auth.searchParams.set('redirect_uri', `${url.origin}/oauth/callback`);
	return Response.redirect(auth.toString(), 302);
}

async function oauthCallback(env: Env, url: URL): Promise<Response> {
	const state = url.searchParams.get('state') ?? '';
	const code = url.searchParams.get('code');
	if (!code || !(await env.TOKENS.get(`oauth-state:${state}`))) {
		return page('Square was not connected', `Square said: ${escapeHtml(url.searchParams.get('error_description') ?? url.searchParams.get('error') ?? 'the link expired')}. Open /oauth/start and try again.`, 400);
	}
	await env.TOKENS.delete(`oauth-state:${state}`);
	const tok = await tokenRequest(env, {
		grant_type: 'authorization_code',
		code,
		redirect_uri: `${url.origin}/oauth/callback`,
	});
	await saveTokens(env, tok, SCOPES);
	return page('Square is connected', 'The booking form on your website can now show free times and create bookings. You can close this tab.');
}

async function tokenRequest(env: Env, extra: Json): Promise<Json> {
	const res = await fetch(`${base(env)}/oauth2/token`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', 'Square-Version': SQUARE_VERSION },
		body: JSON.stringify({ client_id: env.SQUARE_APP_ID, client_secret: env.SQUARE_APP_SECRET, ...extra }),
	});
	const data = (await res.json()) as Json;
	if (!res.ok || !data.access_token) throw new Error(`Square token error: ${JSON.stringify(data.errors ?? data)}`);
	return data;
}

async function saveTokens(env: Env, tok: Json, scopes?: string[]) {
	const prev = JSON.parse((await env.TOKENS.get('oauth')) ?? '{}');
	await env.TOKENS.put(
		'oauth',
		JSON.stringify({
			access_token: tok.access_token,
			expires_at: tok.expires_at,
			// Square's code-flow refresh token doesn't change, but keep the newest one if sent.
			refresh_token: tok.refresh_token ?? prev.refresh_token,
			// What the owner allowed when they connected, so the Worker knows if it may take payments.
			scopes: scopes ?? prev.scopes,
		}),
	);
}

async function accessToken(env: Env): Promise<string> {
	const raw = await env.TOKENS.get('oauth');
	if (!raw) throw new HttpError(503, 'Online booking is not connected yet. Please call us to book.');
	const tok = JSON.parse(raw);
	// Access tokens last 30 days; refresh when fewer than 7 remain.
	if (new Date(tok.expires_at).getTime() - Date.now() < 7 * 86400_000) {
		const fresh = await tokenRequest(env, { grant_type: 'refresh_token', refresh_token: tok.refresh_token });
		await saveTokens(env, fresh);
		return fresh.access_token;
	}
	return tok.access_token;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function square(env: Env, method: string, path: string, body?: Json): Promise<Json> {
	const res = await fetch(`${base(env)}${path}`, {
		method,
		headers: {
			Authorization: `Bearer ${await accessToken(env)}`,
			'Content-Type': 'application/json',
			'Square-Version': SQUARE_VERSION,
		},
		body: body ? JSON.stringify(body) : undefined,
	});
	const data = (await res.json().catch(() => ({}))) as Json;
	if (!res.ok) {
		console.error('Square error', method, path, res.status, JSON.stringify(data.errors ?? data));
		const err = data.errors?.[0];
		if (path === '/v2/bookings' && (res.status === 400 || res.status === 409) && /availab|conflict|booked/i.test(err?.detail ?? '')) {
			throw new HttpError(409, 'Sorry, that time was just taken. Please pick another.');
		}
		if (path === '/v2/payments' && (res.status === 400 || res.status === 402)) {
			console.warn('Card refused:', err?.code);
			throw new HttpError(402, `${CARD_ERRORS[err?.code] ?? 'The card could not be charged.'} Nothing was booked or charged.`);
		}
		if (err?.field === 'phone' || /phone/i.test(err?.detail ?? '')) throw new HttpError(400, 'Please check your phone number.');
		throw new SquareError(res.status, `Square ${res.status} on ${path}: ${err?.code ?? ''} ${err?.detail ?? ''}`);
	}
	return data;
}

async function rateCheck(env: Env, key: string, max: number, message: string) {
	const prev = JSON.parse((await env.TOKENS.get(key)) ?? '{}');
	const n = prev.until > Date.now() ? Number(prev.n ?? 0) : 0;
	if (n >= max) throw new HttpError(429, message);
}

/** Counts one event. The window starts at the first event and isn't pushed back by later ones. */
async function rateBump(env: Env, key: string, windowSec: number) {
	const now = Date.now();
	const prev = JSON.parse((await env.TOKENS.get(key)) ?? '{}');
	const fresh = !prev.until || prev.until <= now;
	const until = fresh ? now + windowSec * 1000 : prev.until;
	const n = fresh ? 1 : (prev.n ?? 0) + 1;
	// KV allows 1,000 writes a day on the free plan: never fail a booking over the counter.
	// KV's own expiry needs at least 60 seconds.
	await env.TOKENS.put(key, JSON.stringify({ n, until }), { expirationTtl: Math.max(60, Math.ceil((until - now) / 1000)) }).catch((e) =>
		console.warn('rate limit write failed', e),
	);
}

// Short-lived caches use Cloudflare's edge cache, which is free and unlimited, not KV
// (KV allows only 1,000 writes a day on the free plan). The edge cache works on a custom
// domain; on workers.dev it is skipped, so every request asks Square, which is fine.
const CACHE_ORIGIN = 'https://booking-cache.internal/';

async function cacheGet(key: string): Promise<any | null> {
	try {
		const res = await (globalThis as any).caches?.default?.match(CACHE_ORIGIN + key);
		return res ? await res.json() : null;
	} catch {
		return null;
	}
}

async function cachePut(key: string, value: unknown, ttlSec: number) {
	try {
		await (globalThis as any).caches?.default?.put(
			CACHE_ORIGIN + key,
			new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${ttlSec}` } }),
		);
	} catch {
		/* caching is best-effort */
	}
}

async function cacheDelete(key: string) {
	try {
		await (globalThis as any).caches?.default?.delete(CACHE_ORIGIN + key);
	} catch {
		/* best-effort */
	}
}

function corsHeaders(req: Request, env: Env): Record<string, string> {
	const origin = req.headers.get('Origin') ?? '';
	const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
	const ok = allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
	return ok
		? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
		: { Vary: 'Origin' };
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
	return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

function page(title: string, text: string, status = 200) {
	return new Response(
		`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><body style="font-family:system-ui;max-width:32rem;margin:15vh auto;padding:0 16px;color:#1f3a2c;background:#f7f3ea"><h1>${title}</h1><p>${text}</p></body>`,
		{ status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
	);
}

function escapeHtml(s: string) {
	return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function num(v: string | undefined, fallback: number) {
	const n = Number(v);
	return Number.isFinite(n) && v !== '' && v !== undefined ? n : fallback;
}

function clean(v: unknown, max: number) {
	return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function money(cents: number) {
	return `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}

/** US numbers to E.164 (+1XXXXXXXXXX); other numbers must already start with +. */
export function normalizePhone(raw: string): string {
	const digits = raw.replace(/[^\d+]/g, '');
	if (/^\+\d{8,15}$/.test(digits)) return digits;
	const d = digits.replace(/\D/g, '');
	if (d.length === 10) return `+1${d}`;
	if (d.length === 11 && d.startsWith('1')) return `+${d}`;
	return '';
}

/** YYYY-MM-DD of an instant in the given time zone. */
/** "Dec 27, 2026, 12:05 AM EST" in the sauna's time zone. */
export function localDateTime(d: Date, timeZone: string): string {
	const zone = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(d).find((p) => p.type === 'timeZoneName')?.value;
	return `${new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium', timeStyle: 'short' }).format(d)}${zone ? ` ${zone}` : ''}`;
}

export function localDate(d: Date, timeZone: string): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** The UTC instant of local midnight on y-m-d in the given time zone. */
export function zonedTimeToUtc(y: number, m: number, d: number, timeZone: string): Date {
	const guess = Date.UTC(y, m - 1, d);
	const offset = tzOffset(new Date(guess), timeZone);
	const first = guess - offset;
	// Second pass handles a DST change between the guess and the real instant.
	return new Date(guess - tzOffset(new Date(first), timeZone));
}

function tzOffset(d: Date, timeZone: string): number {
	const p = Object.fromEntries(
		new Intl.DateTimeFormat('en-US', {
			timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
		})
			.formatToParts(d)
			.map((x) => [x.type, x.value]),
	);
	const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
	return asUtc - Math.floor(d.getTime() / 1000) * 1000;
}
