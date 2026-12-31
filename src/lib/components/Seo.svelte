<script lang="ts">
	import { page } from '$app/state';
	import { site } from '#lib';
	import { t, lang, languages, href, plainPath, type Lang } from '#lib';
	let { title, description }: { title: string; description?: string } = $props();
	const d = $derived(t());
	// Search engines and link previews need full addresses on the real domain.
	const origin = 'https://graftonsauna.com';
	const path = $derived(plainPath(page.url.pathname));
	const abs = (link: string) => new URL(link, page.url.href).pathname;
	const url = (l: Lang) => `${origin}${abs(href(path, l))}`;
	const fullTitle = $derived(title === d.home.seoTitle ? `${site.name} · ${d.tagline}` : `${title} · ${site.name}`);
	const desc = $derived(description ?? d.tagline);
	// Picture shown when the link is shared (WhatsApp, iMessage, Facebook...): 1200×630.
	const shareImage = `${origin}/images/share.jpg`;

	// Business details for Google (address, phone, hours), on the home page only.
	const business = $derived(
		path === '/'
			? JSON.stringify({
					'@context': 'https://schema.org',
					'@type': 'DaySpa',
					name: site.name,
					url: `${origin}/`,
					image: shareImage,
					logo: `${origin}/apple-touch-icon.png`,
					telephone: site.phoneHref.replace('tel:', ''),
					email: site.email,
					address: {
						'@type': 'PostalAddress',
						streetAddress: site.address[0],
						addressLocality: 'Grafton',
						addressRegion: 'OH',
						postalCode: '44044',
						addressCountry: 'US',
					},
					geo: { '@type': 'GeoCoordinates', latitude: 41.3149946, longitude: -82.0161569 },
					openingHoursSpecification: {
						'@type': 'OpeningHoursSpecification',
						dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
						opens: '00:00',
						closes: '23:59',
					},
					priceRange: '$$$',
				})
			: '',
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={url(lang())} />
	{#each languages as l}
		<link rel="alternate" hreflang={l.htmlLang} href={url((l.prefix || 'en') as Lang)} />
	{/each}
	<link rel="alternate" hreflang="x-default" href={url('en')} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={site.name} />
	<meta property="og:title" content={fullTitle} />
	<meta property="og:description" content={desc} />
	<meta property="og:url" content={url(lang())} />
	<meta property="og:image" content={shareImage} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:locale" content={d.locale.replace('-', '_')} />
	<meta name="twitter:card" content="summary_large_image" />
	{#if business}
		{@html `<script type="application/ld+json">${business.replace(/</g, '\\u003c')}</script>`}
	{/if}
</svelte:head>
