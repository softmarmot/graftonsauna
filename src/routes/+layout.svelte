<script lang="ts">
	// Fonts are bundled and served from the site itself (no request to Google Fonts).
	// Latin subset only, same weights the Google Fonts link used to load.
	import '@fontsource/cormorant-garamond/latin-400.css';
	import '@fontsource/cormorant-garamond/latin-400-italic.css';
	import '@fontsource/cormorant-garamond/latin-500.css';
	import '@fontsource/cormorant-garamond/latin-600.css';
	import '@fontsource/jost/latin-400.css';
	import '@fontsource/jost/latin-500.css';
	// Cyrillic for the Ukrainian and Russian pages. Browsers download these only when a page
	// uses Cyrillic letters (unicode-range). The Marcellus logo font has no Cyrillic, but the
	// wordmark stays in Latin letters.
	import '@fontsource/cormorant-garamond/cyrillic-400.css';
	import '@fontsource/cormorant-garamond/cyrillic-400-italic.css';
	import '@fontsource/cormorant-garamond/cyrillic-500.css';
	import '@fontsource/cormorant-garamond/cyrillic-600.css';
	import '@fontsource/jost/cyrillic-400.css';
	import '@fontsource/jost/cyrillic-500.css';
	import '@fontsource/marcellus/latin-400.css';
	import '../app.css';
	import { page } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import Logo from '#lib/components/Logo.svelte';
	import BookingSlot from '#lib/components/BookingSlot.svelte';
	import { onMount } from 'svelte';
	import { site, nav, booking, bookHref, bookAttrs, mapUrl, reveal, loadSquare } from '#lib';
	import { t, lang, languages, href, plainPath, type Lang } from '#lib';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let open = $state(false);
	// Live business details and prices from Square (the built pages carry a snapshot).
	onMount(() => {
		if (booking.form) loadSquare();
	});
	const year = new Date().getFullYear();
	const d = $derived(t());
	const path = $derived(plainPath(page.url.pathname));
	const isCurrent = (href: string) => path.replace(/\/$/, '') === href.replace(/\/$/, '');
	const codeOf = (prefix: string) => (prefix || 'en') as Lang;
	// Pre-rendered pages carry <html lang> already (hooks.server.ts); keep it right when the
	// visitor switches language without a full page load.
	$effect(() => {
		document.documentElement.lang = d.htmlLang;
	});

	// Header picks up a soft shadow once the page scrolls under it.
	let scrolled = $state(false);
	$effect(() => {
		const onScroll = () => (scrolled = window.scrollY > 8);
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	});

	// Crossfade between pages where the browser supports View Transitions.
	// Other browsers (and reduced-motion visitors) just navigate as before.
	onNavigate((navigation) => {
		if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		return new Promise((done) => {
			document.startViewTransition(async () => {
				done();
				await navigation.complete;
			});
		});
	});
</script>

<div class="demo-note">{d.demoNote}</div>

<!-- Language switcher: English, Ukrainian, Russian. Keeps the visitor on the same page. -->
{#snippet switcher(cls: string)}
	<nav class="header__langs {cls}" aria-label={d.languageLabel}>
		{#each languages as l}
			<a
				href={href(path, codeOf(l.prefix))}
				hreflang={l.htmlLang}
				lang={l.htmlLang}
				title={l.name}
				aria-current={codeOf(l.prefix) === lang() ? 'true' : undefined}
				data-sveltekit-noscroll
				onclick={() => (open = false)}
			>{l.short}</a>
		{/each}
	</nav>
{/snippet}

<header class="header" class:is-open={open} class:is-scrolled={scrolled}>
	<div class="container header__inner">
		<a href={href('/')} class="header__logo" onclick={() => (open = false)}><Logo /></a>
		<nav class="header__nav" id="site-nav" aria-label="Main">
			{#each nav as item}
				<a href={href(item.href)} aria-current={isCurrent(item.href) ? 'page' : undefined} onclick={() => (open = false)}>{d.nav[item.key]}</a>
			{/each}
			<a class="header__phone header__phone--mobile" href={site.phoneHref}>{site.phone}</a>
			{@render switcher('header__langs--mobile')}
		</nav>
		<div class="header__actions">
			<a class="header__phone" href={site.phoneHref}>{site.phone}</a>
			{@render switcher('header__langs--desktop')}
			<a class="btn" href={bookHref} {...bookAttrs}>{d.bookNow}</a>
			<button class="header__toggle" aria-controls="site-nav" aria-expanded={open} aria-label={d.menuButton} onclick={() => (open = !open)}>
				<span></span><span></span><span></span>
			</button>
		</div>
	</div>
</header>

<main use:reveal={page.url.pathname}>
	{@render children()}
	<BookingSlot />
</main>

<footer class="footer">
	<div class="container footer__grid">
		<div>
			<Logo tone="light" />
			<p class="footer__tag">{d.tagline}</p>
			{#if site.instagram || site.facebook}
			<div class="footer__social">
				{#if site.instagram}<a href={site.instagram} aria-label="Instagram"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg></a>{/if}
				{#if site.facebook}<a href={site.facebook} aria-label="Facebook"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M14 8h3V4h-3c-2.8 0-4 1.7-4 4.2V10H7v4h3v7h4v-7h3l.5-4H14V8.6c0-.4.3-.6.6-.6z" /></svg></a>{/if}
			</div>
			{/if}
		</div>
		<div>
			<h4>{d.footer.visit}</h4>
			<p>{site.address[0]}<br />{site.address[1]}</p>
			<a href={mapUrl()} target="_blank" rel="noopener">{d.footer.directions}</a>
		</div>
		<div>
			<h4>{d.footer.hours}</h4>
			<ul class="footer__hours">
				<li>{d.open247.title}</li>
				<li>{d.open247.note}</li>
			</ul>
		</div>
		<div>
			<h4>{d.footer.contact}</h4>
			<p><a href={site.phoneHref}>{site.phone}</a><br /><a href="mailto:{site.email}">{site.email}</a></p>
			<h4>{d.footer.explore}</h4>
			<p class="footer__links">
				{#each nav.slice(1) as n}<a href={href(n.href)}>{d.nav[n.key]}</a>{/each}
			</p>
		</div>
	</div>
	<div class="container footer__bottom">
		<span>{d.footer.rights(year, site.name)}</span>
		<span>{d.footer.payments}</span>
		<span><a href={href('/waiver')}>{d.waiver.seoTitle}</a></span>
		<span>{d.footer.developedBy} <a href={site.credit.url} target="_blank" rel="noopener">{site.credit.name}</a></span>
	</div>
</footer>

<style>
	.header { position: sticky; top: 0; z-index: 50; background: rgba(251, 249, 244, 0.94); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); transition: box-shadow 0.3s ease; view-transition-name: site-header; }
	.header.is-scrolled { box-shadow: 0 6px 24px -14px rgba(20, 42, 31, 0.35); }
	.header__inner { display: flex; align-items: center; gap: 28px; min-height: 84px; }
	.header__logo { text-decoration: none; flex: none; }
	.header__nav { display: flex; gap: 26px; margin-left: auto; }
	.header__nav a { position: relative; text-decoration: none; color: var(--ink); font-size: 0.8rem; letter-spacing: 0.16em; text-transform: uppercase; padding: 6px 0; transition: color 0.2s; }
	/* Underline draws in from the left on hover. */
	.header__nav a::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 1.5px; background: var(--wood); transform: scaleX(0); transform-origin: left; transition: transform 0.3s ease; }
	.header__nav a:hover, .header__nav a[aria-current='page'] { color: var(--green); }
	.header__nav a:hover::after, .header__nav a[aria-current='page']::after { transform: scaleX(1); }
	@media (prefers-reduced-motion: reduce) { .header__nav a::after { transition: none; } }
	.header__actions { display: flex; align-items: center; gap: 18px; }
	.header__actions .btn { padding: 11px 22px; }
	.header__phone { text-decoration: none; font-size: 0.9rem; color: var(--green); white-space: nowrap; }
	.header__nav .header__phone--mobile { display: none; }
	.header__toggle { display: none; background: none; border: 0; width: 40px; height: 40px; padding: 8px; cursor: pointer; }
	.header__toggle span { display: block; height: 2px; background: var(--green); margin: 5px 0; transition: transform 0.2s, opacity 0.2s; }

	.header__langs { display: flex; gap: 2px; }
	.header__langs a { text-decoration: none; font-size: 0.72rem; letter-spacing: 0.12em; color: var(--muted); padding: 6px 6px; border-radius: 4px; }
	.header__langs a:hover { color: var(--green); }
	.header__langs a[aria-current='true'] { color: var(--green); font-weight: 500; box-shadow: inset 0 -1.5px 0 var(--wood); border-radius: 0; }
	.header__nav .header__langs--mobile { display: none; }

	@media (max-width: 1180px) { .header__actions .header__phone { display: none; } }
	/* Ukrainian and Russian menu labels are longer: tighten the menu before it wraps. */
	@media (max-width: 1280px) { .header__nav { gap: 18px; } .header__nav a { letter-spacing: 0.1em; } }
	@media (max-width: 980px) {
		.header__toggle { display: block; }
		.header__nav { position: absolute; top: 100%; left: 0; right: 0; flex-direction: column; gap: 0; padding: 8px 20px 20px; background: var(--paper); border-bottom: 1px solid var(--line); display: none; }
		.is-open .header__nav { display: flex; }
		.header__nav a { padding: 14px 0; border-bottom: 1px solid var(--line); }
		.header__nav a::after { display: none; }
		.header__nav .header__phone--mobile { display: block; color: var(--green); }
		.header__nav .header__langs--mobile { display: flex; gap: 8px; padding-top: 14px; }
		.header__nav .header__langs--mobile a { border-bottom: 0; padding: 8px 12px; font-size: 0.85rem; border: 1px solid var(--line); border-radius: 4px; box-shadow: none; }
		.header__nav .header__langs--mobile a[aria-current='true'] { background: var(--green); color: var(--cream); border-color: var(--green); }
		.header__actions .header__langs--desktop { display: none; }
		.header__actions { margin-left: auto; }
		.is-open .header__toggle span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
		.is-open .header__toggle span:nth-child(2) { opacity: 0; }
		.is-open .header__toggle span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }
	}
	@media (max-width: 420px) { .header__actions .btn { padding: 10px 16px; letter-spacing: 0.1em; } }

	.footer { background: var(--green-deep); color: rgba(247, 243, 234, 0.8); padding: 72px 0 28px; font-size: 0.95rem; }
	.footer a { color: var(--cream); text-decoration: none; }
	.footer a:hover { text-decoration: underline; }
	.footer h4 { color: var(--cream); font-family: var(--font-body); font-size: 0.75rem; letter-spacing: 0.25em; text-transform: uppercase; margin-bottom: 12px; font-weight: 500; }
	.footer__grid { display: grid; grid-template-columns: 1.3fr 1fr 1.2fr 1fr; gap: 40px; }
	.footer__tag { margin-top: 18px; font-family: var(--font-head); font-style: italic; font-size: 1.2rem; }
	.footer__social { display: flex; gap: 14px; }
	.footer__hours { list-style: none; padding: 0; margin: 0; }
	.footer__hours li { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; }
	.footer__links { display: flex; flex-direction: column; gap: 2px; }
	.footer__bottom { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-top: 56px; padding-top: 22px; border-top: 1px solid rgba(247, 243, 234, 0.15); font-size: 0.8rem; color: rgba(247, 243, 234, 0.55); }
	@media (max-width: 900px) { .footer__grid { grid-template-columns: 1fr 1fr; } }
	@media (max-width: 560px) { .footer__grid { grid-template-columns: 1fr; } }
	/* Phones: give footer links a finger-sized tap area (about 44px tall) without changing the look. */
	@media (pointer: coarse) {
		.footer__grid a, .footer__bottom a { display: inline-block; padding: 10px 0; }
		.footer__links { gap: 0; }
	}
</style>
