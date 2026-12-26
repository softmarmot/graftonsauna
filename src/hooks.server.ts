import type { Handle } from '@sveltejs/kit/hooks';

// <html lang> for each pre-rendered page: "uk" and "ru" under /uk and /ru, else "en".
export const handle: Handle = ({ event, resolve }) => {
	const l = event.params.lang;
	const lang = l === 'uk' || l === 'ru' ? l : 'en';
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};
