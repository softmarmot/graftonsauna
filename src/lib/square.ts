// Fetches the live business details and prices from Square, through the booking server
// (worker/: GET /api/business and /api/service), and updates `site` and `pricing`.
// If Square can't be reached the snapshot in site.svelte.ts stays on the page.
import { booking, pricing, site } from './site.svelte';


interface Business {
	name: string;
	phone: string;
	email: string;
	address: string[];
	mapQuery: string;
	instagram: string;
	facebook: string;
}
interface Service {
	description?: string;
	includedGuests: number;
	maxExtraGuests: number;
	extraGuestCents: number;
	jacuzziCents: number;
	variations: { minutes: number; priceCents: number }[];
}

/** "+12167048163" -> { phone: "(216) 704-8163", href: "tel:+12167048163" } */
export function formatPhone(raw: string) {
	const digits = raw.replace(/\D/g, '');
	const us = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits.length === 10 ? digits : '';
	return us
		? { phone: `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}`, href: `tel:+1${us}` }
		: { phone: raw, href: `tel:${raw.replace(/[^\d+]/g, '')}` };
}

const titleCase = (s: string) => s.replace(/\b([A-Z])([A-Z]+)\b/g, (_, a, b) => a + b.toLowerCase());

async function get<T>(path: string): Promise<T | null> {
	try {
		const res = await fetch(`${booking.apiUrl}${path}`);
		return res.ok ? ((await res.json()) as T) : null;
	} catch {
		return null;
	}
}

let started = false;

export async function loadSquare() {
	if (started) return;
	started = true;
	const [biz, svc] = await Promise.all([get<Business>('/api/business'), get<Service>('/api/service')]);

	if (biz?.name) {
		site.name = biz.name;
		site.wordmark = biz.name.replace(/\s*sauna\s*$/i, '').toUpperCase() || site.wordmark;
		if (biz.phone) {
			const p = formatPhone(biz.phone);
			site.phone = p.phone;
			site.phoneHref = p.href;
		}
		if (biz.email) site.email = biz.email;
		if (biz.address?.length) site.address = biz.address.map(titleCase);
		if (biz.mapQuery) site.mapQuery = biz.mapQuery;
		site.instagram = biz.instagram ?? '';
		site.facebook = biz.facebook ?? '';
	}

	if (svc?.variations?.length) {
		pricing.lengths = svc.variations.map((v) => ({ hours: Math.round((v.minutes / 60) * 10) / 10, price: Math.round(v.priceCents / 100) }));
		pricing.includedGuests = svc.includedGuests;
		pricing.maxGuests = svc.includedGuests + svc.maxExtraGuests;
		pricing.extraGuest = Math.round(svc.extraGuestCents / 100);
		pricing.jacuzzi = Math.round(svc.jacuzziCents / 100);
		if (svc.description) pricing.description = svc.description;
	}
}
