<script lang="ts">
	import { page } from '$app/state';
	import { site } from '#lib';
	import { t, languages, href, plainPath, type Lang } from '#lib';
	let { title, description }: { title: string; description?: string } = $props();
	const d = $derived(t());
	// Same page in the other languages, for search engines.
	const origin = 'https://graftonsauna.com';
	const path = $derived(plainPath(page.url.pathname));
	const abs = (link: string) => new URL(link, page.url.href).pathname;
</script>

<svelte:head>
	<title>{title === d.home.seoTitle ? `${site.name} · ${d.tagline}` : `${title} · ${site.name}`}</title>
	<meta name="description" content={description ?? d.tagline} />
	{#each languages as l}
		<link rel="alternate" hreflang={l.htmlLang} href="{origin}{abs(href(path, (l.prefix || 'en') as Lang))}" />
	{/each}
	<link rel="alternate" hreflang="x-default" href="{origin}{abs(href(path, 'en'))}" />
</svelte:head>
