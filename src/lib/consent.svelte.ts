/**
 * Cookie consent.
 *
 * The site itself sets no cookies and runs no analytics. The only things that can set
 * cookies are third-party embeds: the Google Maps iframe (Google sets its own cookies),
 * and Square's booking iframe if `booking.serviceUrl` / `booking.widgetScriptSrc` are
 * turned on. Those wait for consent. Our own booking form talks to our own Worker and
 * sets nothing, so it always shows.
 *
 * The choice is kept in localStorage (not a cookie) under STORAGE_KEY. Bump VERSION when
 * a new kind of third-party content is added, so visitors are asked again.
 */
const STORAGE_KEY = 'gs-consent';
const VERSION = 1;

export type ConsentChoice = 'accepted' | 'rejected';

export const consent = $state<{ choice: ConsentChoice | null; ready: boolean; open: boolean }>({
	choice: null,
	// False until the stored choice has been read in the browser, so the banner never
	// flashes on pages that were prerendered without it.
	ready: false,
	// True while the banner is shown (first visit, or "Cookie settings" in the footer).
	open: false
});

/** True when third-party embeds that may set cookies are allowed to load. */
export const embedsAllowed = () => consent.choice === 'accepted';

export function loadConsent() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const saved = raw ? JSON.parse(raw) : null;
		if (saved?.v === VERSION && (saved.choice === 'accepted' || saved.choice === 'rejected')) {
			consent.choice = saved.choice;
		}
	} catch {
		// Storage blocked (private mode, strict settings): ask every visit, default to off.
	}
	consent.open = consent.choice === null;
	consent.ready = true;
}

export function setConsent(choice: ConsentChoice) {
	consent.choice = choice;
	consent.open = false;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: VERSION, choice, at: new Date().toISOString() }));
	} catch {
		// Not saved; the choice still holds for this page view.
	}
}

export const openConsent = () => (consent.open = true);
