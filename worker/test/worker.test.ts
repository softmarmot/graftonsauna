// Runs the Worker against a fake Square API: node --experimental-strip-types --test test/*.test.ts
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { normalizePhone, zonedTimeToUtc, localDate, type Env, type KVNamespace } from '../src/index.ts';

class MemKV implements KVNamespace {
	m = new Map<string, string>();
	async get(k: string) { return this.m.get(k) ?? null; }
	async put(k: string, v: string) { this.m.set(k, v); }
	async delete(k: string) { this.m.delete(k); }
}

const SQ = 'https://square.test';
let kv: MemKV;
let calls: { method: string; path: string; body: any; auth: string | null }[];
let slots: string[];
let customers: { id: string; phone: string }[];
let rejectModifiers = false;
let cardError: string | null = null;
let failBooking = false;
let failCapture = false;

const env = (): Env => ({
	TOKENS: kv,
	SQUARE_APP_ID: 'app',
	SQUARE_APP_SECRET: 'secret',
	SQUARE_LOCATION_ID: 'LOC',
	SQUARE_SERVICE_ID: 'ITEM',
	TIMEZONE: 'America/New_York',
	ALLOWED_ORIGINS: 'https://softmarmot.github.io',
	INCLUDED_GUESTS: '4',
	MAX_EXTRA_GUESTS: '4',
	EXTRA_GUEST_CENTS: '5000',
	JACUZZI_CENTS: '5000',
	SQUARE_BASE: SQ,
});

const inDays = (d: number, hourUtc = 15) => {
	const t = new Date(Date.now() + d * 86400_000);
	t.setUTCHours(hourUtc, 0, 0, 0);
	return t.toISOString().replace('.000Z', 'Z');
};

beforeEach(() => {
	kv = new MemKV();
	kv.m.set('oauth', JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_at: new Date(Date.now() + 20 * 86400_000).toISOString() }));
	calls = [];
	rejectModifiers = false;
	cardError = null;
	failBooking = false;
	failCapture = false;
	slots = [inDays(3, 15), inDays(3, 19), inDays(4, 15)];
	customers = [{ id: 'C1', phone: '+15555550100' }];
	globalThis.fetch = (async (input: string, init: any = {}) => {
		const url = new URL(input);
		const body = init.body ? JSON.parse(init.body) : undefined;
		calls.push({ method: init.method ?? 'GET', path: url.pathname, body, auth: init.headers?.Authorization ?? null });
		const ok = (d: any) => new Response(JSON.stringify(d), { status: 200 });
		const pay = url.pathname.match(/^\/v2\/payments\/(\w+)\/(complete|cancel)$/);
		if (pay) {
			if (pay[2] === 'complete' && failCapture) return new Response(JSON.stringify({ errors: [{ code: 'BAD_REQUEST', detail: 'expired' }] }), { status: 400 });
			return ok({ payment: { id: pay[1], status: pay[2] === 'complete' ? 'COMPLETED' : 'CANCELED', receipt_url: 'https://squareup.com/receipt/preview/P1' } });
		}
		if (/^\/v2\/bookings\/\w+\/cancel$/.test(url.pathname)) return ok({ booking: { id: 'B1', status: 'CANCELLED_BY_SELLER' } });
		switch (url.pathname) {
			case '/v2/catalog/object/ITEM':
				return ok({
					related_objects: [
						{ type: 'MODIFIER_LIST', id: 'ML1', modifier_list_data: { name: 'Extra guests', modifiers: [1, 2, 3, 4].map((n) => ({ id: `MG${n}`, modifier_data: { name: `+${n}`, price_money: { amount: n * 5000 } } })) } },
						{ type: 'MODIFIER_LIST', id: 'ML2', modifier_list_data: { name: 'Hot jacuzzi', modifiers: [{ id: 'MJ', modifier_data: { name: 'Hot jacuzzi', price_money: { amount: 6000 } } }] } },
						{ type: 'MODIFIER_LIST', id: 'ML3', modifier_list_data: { name: 'Unrelated', modifiers: [{ id: 'MX', modifier_data: { name: 'Towel', price_money: { amount: 500 } } }] } },
					],
					object: {
						type: 'ITEM',
						item_data: {
							name: 'Private sauna',
							description_plaintext: 'Private use of the whole room.',
							modifier_list_info: [{ modifier_list_id: 'ML1' }, { modifier_list_id: 'ML2' }],
							variations: [
								{ id: 'V3', version: 7, item_variation_data: { name: '3 hours', service_duration: 3 * 3600_000, price_money: { amount: 30000 }, available_for_booking: true } },
								{ id: 'V2', version: 7, item_variation_data: { name: '2 hours', service_duration: 2 * 3600_000, price_money: { amount: 25000 }, available_for_booking: true } },
								{ id: 'VX', version: 7, item_variation_data: { name: 'hidden', service_duration: 1, price_money: { amount: 1 }, available_for_booking: false } },
							],
						},
					},
				});
			case '/v2/bookings/availability/search': {
				const r = body.query.filter.start_at_range;
				const s = new Date(r.start_at).getTime(), e = new Date(r.end_at).getTime();
				return ok({
					availabilities: slots
						.filter((x) => { const t = new Date(x).getTime(); return t >= s && t < e; })
						.map((x) => ({ start_at: x, appointment_segments: [{ team_member_id: 'TM', service_variation_version: 7, duration_minutes: 120 }] })),
				});
			}
			case '/v2/customers/search': {
				const c = customers.find((c) => c.phone === body.query.filter.phone_number.exact);
				return ok(c ? { customers: [{ id: c.id }] } : {});
			}
			case '/v2/customers':
				customers.push({ id: 'C2', phone: body.phone_number });
				return ok({ customer: { id: 'C2' } });
			case '/v2/payments':
				if (cardError) return new Response(JSON.stringify({ errors: [{ category: 'PAYMENT_METHOD_ERROR', code: cardError }] }), { status: 402 });
				return ok({ payment: { id: 'P1', status: 'APPROVED' } });
			case '/v2/bookings':
				if (failBooking) return new Response(JSON.stringify({ errors: [{ code: 'INTERNAL_SERVER_ERROR', detail: 'boom' }] }), { status: 500 });
				if (rejectModifiers && body.booking.appointment_segments[0].modifier_ids) {
					return new Response(JSON.stringify({ errors: [{ code: 'BAD_REQUEST', detail: 'Unknown field modifier_ids' }] }), { status: 400 });
				}
				slots = slots.filter((x) => x !== body.booking.start_at);
				return ok({ booking: { id: 'B1', version: 0 } });
			case '/v2/locations/LOC':
				return ok({
					location: {
						name: 'Main', business_name: 'Grafton Sauna', phone_number: '+1 216-704-8163', business_email: 'hi@example.com',
						address: { address_line_1: '1 Main St', locality: 'Grafton', administrative_district_level_1: 'OH', postal_code: '44044' },
						coordinates: { latitude: 41.3, longitude: -82.0 }, timezone: 'America/New_York',
						business_hours: { periods: [
							{ day_of_week: 'MON', start_local_time: '09:00:00', end_local_time: '17:00:00' },
							{ day_of_week: 'TUE', start_local_time: '13:00:00', end_local_time: '21:00:00' },
						] },
						instagram_username: 'graftonsauna',
					},
				});
			case '/oauth2/token':
				return ok({ access_token: 'AT2', refresh_token: 'RT', expires_at: new Date(Date.now() + 30 * 86400_000).toISOString() });
		}
		return new Response('{}', { status: 404 });
	}) as typeof fetch;
});

const call = (path: string, init?: RequestInit) =>
	worker.fetch(new Request(`https://w.test${path}`, { headers: { Origin: 'https://softmarmot.github.io', 'Content-Type': 'application/json' }, ...init }), env());

const bookBody = (over: Record<string, unknown> = {}) => ({
	variationId: 'V2', startAt: slots[0], extraGuests: 2, jacuzzi: true,
	givenName: 'Ann', familyName: 'Lee', phone: '(555) 555-0100', email: 'ann@example.com', note: 'Birthday', waiverAccepted: true, waiverVersion: '2026-12-27', ...over,
});

test('service lists bookable lengths sorted, with add-on prices and CORS', async () => {
	const res = await call('/api/service');
	assert.equal(res.status, 200);
	assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://softmarmot.github.io');
	const d = await res.json();
	assert.deepEqual(d.variations.map((v: any) => [v.id, v.minutes, v.priceCents]), [['V2', 120, 25000], ['V3', 180, 30000]]);
	assert.equal(d.extraGuestCents, 5000);
	assert.equal(d.jacuzziCents, 6000);
	assert.equal(d.variations[0].version, undefined);
});

test('service includes the Square name and description', async () => {
	const d = await (await call('/api/service')).json();
	assert.equal(d.name, 'Private sauna');
	assert.equal(d.description, 'Private use of the whole room.');
});

test('business returns the Square location details', async () => {
	slots = []; // no free times: hours come from the location
	const res = await call('/api/business');
	assert.equal(res.status, 200);
	const d = await res.json();
	assert.equal(d.name, 'Grafton Sauna');
	assert.deepEqual(d.address, ['1 Main St', 'Grafton, OH 44044']);
	assert.equal(d.mapQuery, '41.3,-82');
	assert.deepEqual(d.hours[0], [{ day: 'MON', open: '09:00', close: '17:00' }]);
	assert.deepEqual(d.hours[1], [{ day: 'TUE', open: '13:00', close: '21:00' }]);
	assert.deepEqual(d.hours[5], []);
	assert.equal(d.instagram, 'https://instagram.com/graftonsauna');
	assert.equal(d.facebook, '');
});

test('business hours follow the bookable times when there are any', async () => {
	// Next Tuesday 13:00 and 21:00 New York time (EST, UTC-5), 2-hour shortest session.
	const t = new Date();
	t.setUTCDate(t.getUTCDate() + ((2 - t.getUTCDay() + 7) % 7 || 7));
	const at = (h: number) => { const d = new Date(t); d.setUTCHours(h + 5, 0, 0, 0); return d.toISOString().replace('.000Z', 'Z'); };
	slots = [at(13), at(21)];
	const d = await (await call('/api/business')).json();
	assert.deepEqual(d.hours[1], [{ day: 'TUE', open: '13:00', close: '23:00' }]);
	assert.deepEqual(d.hours[0], []);
});

test('availability groups slots by local date', async () => {
	const month = slots[0].slice(0, 7);
	const d = await (await call(`/api/availability?variation=V2&month=${month}`)).json();
	const all = Object.values(d.days).flat();
	assert.ok(all.includes(slots[0]));
	assert.equal(d.days[localDate(new Date(slots[0]), 'America/New_York')].length >= 1, true);
});

test('availability rejects unknown variation and bad month', async () => {
	assert.equal((await call('/api/availability?variation=NOPE&month=2026-12')).status, 400);
	assert.equal((await call('/api/availability?variation=V2&month=12-2026')).status, 400);
});

test('booking reuses the customer and writes add-ons into the note', async () => {
	const start = slots[0];
	const res = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody()) });
	const d = await res.json();
	assert.equal(res.status, 200, JSON.stringify(d));
	assert.equal(d.totalCents, 25000 + 10000 + 6000);
	const create = calls.find((c) => c.path === '/v2/bookings')!;
	assert.equal(create.body.booking.customer_id, 'C1');
	assert.equal(create.body.booking.start_at, start);
	assert.equal(create.body.booking.seller_note, undefined);
	assert.deepEqual(create.body.booking.appointment_segments[0], { team_member_id: 'TM', service_variation_id: 'V2', service_variation_version: 7, duration_minutes: 120, modifier_ids: ['MG2', 'MJ'] });
	assert.match(create.body.booking.customer_note, /Guests: 6 \(4 included \+ 2 extra, \$100\)/);
	assert.match(create.body.booking.customer_note, /Hot jacuzzi: yes, \$60/);
	assert.match(create.body.booking.customer_note, /Total to pay at the visit: \$410/);
	assert.match(create.body.booking.customer_note, /Note: Birthday/);
	assert.match(create.body.booking.customer_note, /\nWAIVER AGREED online \(version 2026-12-27\) on \w{3} \d+, \d{4}, \d+:\d\d [AP]M E[SD]T, for the whole group\n/);
	const rec = JSON.parse(kv.m.get(`waiver:${d.bookingId}`)!);
	assert.equal(rec.version, '2026-12-27');
	assert.equal(rec.phone, '+15555550100');
	assert.equal(rec.name, 'Ann Lee');
	assert.ok(rec.agreedAt);
	assert.ok(!calls.some((c) => c.path === '/v2/customers'));
	assert.equal(create.auth, 'Bearer AT');
});

test('booking creates a new customer when the phone is new', async () => {
	const res = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ phone: '555-555-0199', jacuzzi: false, extraGuests: 0 })) });
	assert.equal(res.status, 200);
	const cc = calls.find((c) => c.path === '/v2/customers')!;
	assert.equal(cc.body.phone_number, '+15555550199');
	const note = calls.find((c) => c.path === '/v2/bookings')!.body.booking.customer_note;
	assert.match(note, /Guests: 1–4 \(included\)/);
	assert.match(note, /Hot jacuzzi: no/);
});

test('booking without add-ons sends no modifier_ids', async () => {
	await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ extraGuests: 0, jacuzzi: false })) });
	assert.equal(calls.find((c) => c.path === '/v2/bookings')!.body.booking.appointment_segments[0].modifier_ids, undefined);
});

test('if Square rejects modifier_ids, books again without them', async () => {
	rejectModifiers = true;
	const res = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody()) });
	assert.equal(res.status, 200);
	const creates = calls.filter((c) => c.path === '/v2/bookings');
	assert.equal(creates.length, 2);
	assert.equal(creates[1].body.booking.appointment_segments[0].modifier_ids, undefined);
	assert.match(creates[1].body.booking.customer_note, /Hot jacuzzi: yes/);
	assert.notEqual(creates[0].body.idempotency_key, creates[1].body.idempotency_key);
});

test('booking a taken slot returns 409', async () => {
	const res = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ startAt: inDays(5, 15) })) });
	assert.equal(res.status, 409);
});

test('booking validates guests, phone and name', async () => {
	assert.equal((await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ extraGuests: 5 })) })).status, 400);
	assert.equal((await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ phone: '123' })) })).status, 400);
	assert.equal((await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ givenName: ' ' })) })).status, 400);
	assert.ok(!calls.some((c) => c.path === '/v2/bookings'));
});

test('honeypot silently drops bots', async () => {
	const res = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ website: 'spam.example' })) });
	assert.equal(res.status, 200);
	assert.ok(!calls.some((c) => c.path === '/v2/bookings'));
});

test('form mistakes never count toward the limit', async () => {
	for (let i = 0; i < 20; i++) await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ givenName: '' })) });
	assert.equal((await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody()) })).status, 200);
});

test('rate limit after 10 bookings per connection per hour', async () => {
	slots = Array.from({ length: 12 }, (_, i) => inDays(3 + i, 15));
	for (let i = 0; i < 10; i++) {
		const r = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ startAt: slots[0] })) });
		assert.equal(r.status, 200);
	}
	const res = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ startAt: slots[0] })) });
	assert.equal(res.status, 429);
	assert.match((await res.json()).error, /Too many bookings/);
	// The window doesn't move with later attempts, and opens again once it's over.
	const rec = JSON.parse(kv.m.get('rl:booked:unknown')!);
	assert.equal(rec.n, 10);
	kv.m.set('rl:booked:unknown', JSON.stringify({ ...rec, until: Date.now() - 1 }));
	assert.equal((await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ startAt: slots[0] })) })).status, 200);
	assert.equal(JSON.parse(kv.m.get('rl:booked:unknown')!).n, 1);
});

test('5 refused cards block more card attempts, but not the limit for bookings', async () => {
	connectWithPayments();
	cardError = 'CARD_DECLINED';
	for (let i = 0; i < 5; i++) assert.equal((await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:bad' })) })).status, 402);
	const res = await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:bad' })) });
	assert.equal(res.status, 429);
	assert.match((await res.json()).error, /card attempts/);
	assert.equal(kv.m.get('rl:booked:unknown'), undefined);
});

test('limits can be changed in the Worker settings', async () => {
	const e = { ...env(), MAX_BOOKINGS_PER_HOUR: '1' };
	const go = () => worker.fetch(new Request('https://w.test/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bookBody({ startAt: slots[0] })) }), e);
	assert.equal((await go()).status, 200);
	assert.equal((await go()).status, 429);
});

test('not connected yet gives a friendly 503', async () => {
	kv.m.delete('oauth');
	const res = await call('/api/service');
	assert.equal(res.status, 503);
	assert.match((await res.json()).error, /call us/);
});

test('token is refreshed when close to expiry', async () => {
	kv.m.set('oauth', JSON.stringify({ access_token: 'OLD', refresh_token: 'RT', expires_at: new Date(Date.now() + 86400_000).toISOString() }));
	await call('/api/service');
	const tokenCall = calls.find((c) => c.path === '/oauth2/token')!;
	assert.equal(tokenCall.body.grant_type, 'refresh_token');
	assert.equal(calls.find((c) => c.path.startsWith('/v2/catalog'))!.auth, 'Bearer AT2');
	assert.equal(JSON.parse(kv.m.get('oauth')!).access_token, 'AT2');
});

test('oauth start redirects with limited scopes, callback stores tokens', async () => {
	const res = await call('/oauth/start', { redirect: 'manual' });
	assert.equal(res.status, 302);
	const loc = new URL(res.headers.get('Location')!);
	const scope = loc.searchParams.get('scope')!;
	assert.ok(scope.includes('APPOINTMENTS_WRITE'));
	assert.ok(!scope.includes('APPOINTMENTS_ALL'));
	kv.m.delete('oauth');
	const cb = await call(`/oauth/callback?code=abc&state=${loc.searchParams.get('state')}`);
	assert.equal(cb.status, 200);
	assert.equal(JSON.parse(kv.m.get('oauth')!).access_token, 'AT2');
	assert.ok(scope.includes('PAYMENTS_WRITE'));
	assert.ok(JSON.parse(kv.m.get('oauth')!).scopes.includes('PAYMENTS_WRITE'));
	const bad = await call('/oauth/callback?code=abc&state=forged');
	assert.equal(bad.status, 400);
});

test('other origins get no CORS allow header', async () => {
	const res = await worker.fetch(new Request('https://w.test/api/service', { headers: { Origin: 'https://evil.example' } }), env());
	assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
});

test('other paths go to the website files when ASSETS is bound', async () => {
	const seen: string[] = [];
	const e = { ...env(), ASSETS: { fetch: async (r: Request) => { seen.push(new URL(r.url).pathname); return new Response('<html>'); } } };
	const res = await worker.fetch(new Request('https://w.test/about'), e);
	assert.equal(await res.text(), '<html>');
	assert.deepEqual(seen, ['/about']);
	assert.equal((await worker.fetch(new Request('https://w.test/api/nope'), e)).status, 404);
});

test('helpers', () => {
	assert.equal(normalizePhone('(555) 555-0100'), '+15555550100');
	assert.equal(normalizePhone('+44 20 7946 0958'), '+442079460958');
	assert.equal(normalizePhone('12'), '');
	assert.equal(zonedTimeToUtc(2026, 12, 1, 'America/New_York').toISOString(), '2026-12-01T05:00:00.000Z');
	assert.equal(zonedTimeToUtc(2026, 7, 1, 'America/New_York').toISOString(), '2026-07-01T04:00:00.000Z');
	assert.equal(localDate(new Date('2026-12-02T03:00:00Z'), 'America/New_York'), '2026-12-01');
});

// --- Prepayment (PREPAYMENT = "full") ---------------------------------------

const prepayEnv = (): Env => ({ ...env(), PREPAYMENT: 'full' });
const callPrepaid = (path: string, init?: RequestInit) =>
	worker.fetch(new Request(`https://w.test${path}`, { headers: { Origin: 'https://softmarmot.github.io', 'Content-Type': 'application/json' }, ...init }), prepayEnv());
const connectWithPayments = () => {
	const tok = JSON.parse(kv.m.get('oauth')!);
	kv.m.set('oauth', JSON.stringify({ ...tok, scopes: ['APPOINTMENTS_WRITE', 'PAYMENTS_WRITE'] }));
};
const paths = () => calls.map((c) => c.path).filter((p) => /payments|^\/v2\/bookings(\/|$)/.test(p) && !p.includes("availability"));

test('service says payment is required and whether Square can take it', async () => {
	let d = await (await callPrepaid('/api/service')).json();
	assert.deepEqual(d.payment, { mode: 'full', appId: 'app', locationId: 'LOC', ready: false });
	connectWithPayments();
	d = await (await callPrepaid('/api/service')).json();
	assert.equal(d.payment.ready, true);
	d = await (await call('/api/service')).json();
	assert.deepEqual(d.payment, { mode: 'none' });
});

test('prepaid booking authorizes, books, then captures the full total', async () => {
	connectWithPayments();
	const res = await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:ok' })) });
	const d = await res.json();
	assert.equal(res.status, 200, JSON.stringify(d));
	assert.equal(d.paid, true);
	assert.equal(d.receiptUrl, 'https://squareup.com/receipt/preview/P1');
	assert.deepEqual(paths(), ['/v2/payments', '/v2/bookings', '/v2/payments/P1/complete']);
	const auth = calls.find((c) => c.path === '/v2/payments')!.body;
	assert.equal(auth.source_id, 'cnon:ok');
	assert.equal(auth.autocomplete, false);
	assert.deepEqual(auth.amount_money, { amount: 41000, currency: 'USD' });
	assert.equal(auth.customer_id, 'C1');
	assert.equal(auth.location_id, 'LOC');
	assert.match(calls.find((c) => c.path === '/v2/bookings')!.body.booking.customer_note, /^PAID ONLINE: \$410 by card\. Nothing to pay at the visit\./);
});

test('prepaid booking needs a card token', async () => {
	connectWithPayments();
	const res = await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody()) });
	assert.equal(res.status, 400);
	assert.deepEqual(paths(), []);
});

test('prepaid booking is refused until Square is reconnected with payments', async () => {
	const res = await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:ok' })) });
	assert.equal(res.status, 503);
	assert.deepEqual(paths(), []);
});

test('declined card books nothing', async () => {
	connectWithPayments();
	cardError = 'INSUFFICIENT_FUNDS';
	const res = await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:bad' })) });
	assert.equal(res.status, 402);
	assert.match((await res.json()).error, /insufficient funds/);
	assert.deepEqual(paths(), ['/v2/payments']);
});

test('if the booking fails, the card hold is voided', async () => {
	connectWithPayments();
	failBooking = true;
	const res = await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:ok', extraGuests: 0, jacuzzi: false })) });
	assert.equal(res.status, 500);
	assert.deepEqual(paths(), ['/v2/payments', '/v2/bookings', '/v2/payments/P1/cancel']);
});

test('if capturing fails, the booking is cancelled and the hold voided', async () => {
	connectWithPayments();
	failCapture = true;
	const res = await callPrepaid('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:ok' })) });
	assert.equal(res.status, 402);
	assert.deepEqual(paths(), ['/v2/payments', '/v2/bookings', '/v2/payments/P1/complete', '/v2/bookings/B1/cancel', '/v2/payments/P1/cancel']);
});

test('refreshing the token keeps the stored scopes', async () => {
	connectWithPayments();
	const tok = JSON.parse(kv.m.get('oauth')!);
	kv.m.set('oauth', JSON.stringify({ ...tok, expires_at: new Date(Date.now() + 86400_000).toISOString() }));
	await call('/api/service');
	assert.ok(JSON.parse(kv.m.get('oauth')!).scopes.includes('PAYMENTS_WRITE'));
});

// --- PREPAYMENT = "choice": pay now (default) or at the sauna ----------------

const callChoice = (path: string, init?: RequestInit) =>
	worker.fetch(new Request(`https://w.test${path}`, { headers: { Origin: 'https://softmarmot.github.io', 'Content-Type': 'application/json' }, ...init }), { ...env(), PREPAYMENT: 'choice' });

test('choice: paying now charges the card', async () => {
	connectWithPayments();
	const res = await callChoice('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ sourceId: 'cnon:ok' })) });
	assert.equal(res.status, 200);
	assert.equal((await res.json()).paid, true);
	assert.deepEqual(paths(), ['/v2/payments', '/v2/bookings', '/v2/payments/P1/complete']);
});

test('choice: pay at the sauna books with no charge and says so in the note', async () => {
	connectWithPayments();
	const res = await callChoice('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ payAtVisit: true })) });
	assert.equal(res.status, 200);
	assert.equal((await res.json()).paid, false);
	assert.deepEqual(paths(), ['/v2/bookings']);
	assert.match(calls.find((c) => c.path === '/v2/bookings')!.body.booking.customer_note, /NOT PAID\. Total to pay at the visit: \$410/);
});

test('choice: paying now without a card is refused', async () => {
	connectWithPayments();
	const res = await callChoice('/api/book', { method: 'POST', body: JSON.stringify(bookBody()) });
	assert.equal(res.status, 400);
	assert.deepEqual(paths(), []);
});

test('choice: before Square is reconnected, everyone pays at the visit', async () => {
	const d = await (await callChoice('/api/service')).json();
	assert.equal(d.payment.mode, 'choice');
	assert.equal(d.payment.ready, false);
	const res = await callChoice('/api/book', { method: 'POST', body: JSON.stringify(bookBody({ payAtVisit: true })) });
	assert.equal(res.status, 200);
	assert.deepEqual(paths(), ['/v2/bookings']);
});

test('booking without agreeing to the waiver is refused', async () => {
	for (const over of [{ waiverAccepted: false }, { waiverAccepted: undefined }, { waiverVersion: '' }, { waiverAccepted: 'yes' }]) {
		const res = await call('/api/book', { method: 'POST', body: JSON.stringify(bookBody(over)) });
		assert.equal(res.status, 400);
		assert.equal((await res.json()).error, 'Please read and agree to the waiver.');
	}
	assert.ok(!calls.some((c) => c.path === '/v2/bookings'));
});
