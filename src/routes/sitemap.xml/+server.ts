// sitemap.xml for search engines: every page in English, Ukrainian and Russian,
// each listing its other-language versions. Built once at build time.
import { nav } from '#lib';

export const prerender = true;

const origin = 'https://graftonsauna.com';
const prefixes = ['', '/uk', '/ru'];
const langs = ['en', 'uk', 'ru'];
const pages = [...nav.map((n) => n.href as string), '/waiver'];
const url = (prefix: string, path: string) => `${origin}${prefix}${path === '/' ? (prefix ? '' : '/') : path}`;

export function GET() {
	const entries = pages.flatMap((path) =>
		prefixes.map((prefix) => {
			const alternates = prefixes
				.map((p, i) => `    <xhtml:link rel="alternate" hreflang="${langs[i]}" href="${url(p, path)}"/>`)
				.join('\n');
			return `  <url>\n    <loc>${url(prefix, path)}</loc>\n${alternates}\n  </url>`;
		}),
	);
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
	return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
