<script lang="ts">
	import { asset } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import PageHero from '#lib/components/PageHero.svelte';
	import MapEmbed from '#lib/components/MapEmbed.svelte';
	import Hours from '#lib/components/Hours.svelte';
	import { site, mapUrl, clientVideos } from '#lib';
	import { t } from '#lib';
	const c = $derived(t().contact);

	// Header video, moved with the homepage parallax.
	const hero = { ...clientVideos.door, fallback: asset('images/parallax-sauna.jpg') };
</script>

<Seo title={c.seoTitle} description={c.seoDescription(site.name)} />

<PageHero image={hero} eyebrow={c.eyebrow} title={c.title} lead={c.lead} />

<section class="section">
	<div class="container">
		<div class="cards">
			<a class="card c" href={site.phoneHref}><p class="eyebrow">{c.call}</p><h3>{site.phone}</h3><p>{c.callNote}</p></a>
			<a class="card c" href="mailto:{site.email}"><p class="eyebrow">{c.email}</p><h3>{site.email}</h3><p>{c.emailNote}</p></a>
			<a class="card c" href={mapUrl()} target="_blank" rel="noopener"><p class="eyebrow">{c.visit}</p><h3>{site.address[0]}</h3><p>{site.address[1]} · {c.freeParking}</p></a>
		</div>
		<div class="grid-2 lower">
			<div>
				<h2>{c.hours}</h2>
				<Hours />
			</div>
			<div>
				<h2>{c.finding}</h2>
				<p>{site.address[0]}<br />{site.address[1]}</p>
				<p class="note">{c.note}</p>
				<p class="directions"><a class="btn btn--ghost" href={mapUrl()} target="_blank" rel="noopener">{t().getDirections}</a></p>
			</div>
		</div>
	</div>
</section>

<MapEmbed />

<style>
	.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
	.c { text-decoration: none; color: inherit; transition: border-color 0.2s, transform 0.2s; }
	.c:hover { border-color: var(--green); transform: translateY(-2px); }
	.c h3 { font-size: 1.45rem; overflow-wrap: anywhere; }
	.c p:last-child { color: var(--muted); margin: 0; }
	.lower { margin-top: 64px; align-items: start; }
	.directions { margin: 18px 0 0; }
	.note { margin-top: 14px; color: var(--muted); font-size: 0.95rem; }
	@media (max-width: 860px) { .cards { grid-template-columns: 1fr; } }
</style>
