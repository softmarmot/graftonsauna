// Languages: English (main, no URL prefix), then Ukrainian (/uk/...), then Russian (/ru/...).
// The language comes from the URL (src/routes/[[lang=lang]]), so every page is pre-rendered
// once per language. Read t() during rendering (templates, $derived), where `page` is known.
import { page } from '$app/state';
import { resolve } from '$app/paths';
import { en, type Dict } from './i18n/en';
import { uk } from './i18n/uk';
import { ru } from './i18n/ru';

export type { Dict };
export const languages = [en, uk, ru] as const;
export type Lang = 'en' | 'uk' | 'ru';
const byCode: Record<Lang, Dict> = { en, uk, ru };

export const langOf = (param: string | undefined): Lang => (param === 'uk' || param === 'ru' ? param : 'en');
/** The current page's language. */
export const lang = (): Lang => langOf(page.params.lang);
/** The current page's texts. */
export const t = (): Dict => byCode[lang()];

/** The site's base path ("" at the root of the domain). */
const basePath = () => resolve('/[[lang=lang]]', {}).replace(/\/$/, '');

/** Strips the base path and any language prefix: "/uk/about" -> "/about". */
export function plainPath(pathname: string) {
	// resolve() may give a relative base ("..") while pre-rendering: make it absolute.
	const base = new URL(basePath() + '/', page.url.href).pathname.replace(/\/$/, '');
	const p = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
	return p.replace(/^\/(uk|ru)(?=\/|$)/, '') || '/';
}

/** Link to a page ("/about") in a language (default: the current one). */
export function href(path: string, l: Lang = lang()) {
	const base = basePath();
	const prefix = byCode[l].prefix ? `/${byCode[l].prefix}` : '';
	return `${base}${prefix}${path === '/' ? (prefix ? '' : '/') : path}`;
}

/**
 * The booking server answers in English. Translates its message sentence by sentence;
 * any sentence we don't know (e.g. one of Square's own) stays in English.
 */
export function serverMessage(message: string, d: Dict) {
	if (!message || d === en) return message;
	return message
		.split(/(?<=[.!?])\s+/)
		.map((s) => d.serverSentences[s] ?? d.serverSentences[s.replace(/\.$/, '')] ?? s)
		.join(' ');
}

/** Opening hours rows ({ from, to } days, Monday = 0) as text in the given language. */
export function hoursText(rows: { from: number; to: number; periods: { open: string; close: string }[] }[], d: Dict) {
	return rows.map((r) => ({
		days: r.from === r.to ? d.days[r.from] : `${d.days[r.from]} – ${d.days[r.to]}`,
		time: r.periods.length ? r.periods.map((p) => `${d.clock(p.open)} – ${d.clock(p.close)}`).join(', ') : d.closed,
	}));
}
