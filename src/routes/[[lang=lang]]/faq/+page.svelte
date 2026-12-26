<script lang="ts">
	import { asset } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import PageHero from '#lib/components/PageHero.svelte';
	import { heroVideos, pricing, site } from '#lib';
	import { t } from '#lib';
	const f = $derived(t().faq);
	const faqs = $derived(f.items(pricing, site));

	// Header video, moved with the homepage parallax.
	const hero = { ...heroVideos.feetOnWall, fallback: asset('images/parallax-sauna.jpg') };
</script>

<Seo title={f.seoTitle} description={f.seoDescription} />

<PageHero image={hero} eyebrow={f.eyebrow} title={f.title}>
	<p class="lead">{f.leadBefore} <a href={site.phoneHref}>{site.phone}</a> {f.leadOr} <a href="mailto:{site.email}">{site.email}</a>.</p>
</PageHero>

<section class="section">
	<div class="container narrow faq">
		{#each faqs as q, i}
			<details open={i === 0}>
				<summary>{q.q}</summary>
				<p>{q.a}</p>
			</details>
		{/each}
	</div>
</section>

<style>
	.faq { margin-inline: auto; }
	details { border-bottom: 1px solid var(--line); }
	summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: 24px 0; font-family: var(--font-head); font-size: 1.55rem; color: var(--green); }
	summary::-webkit-details-marker { display: none; }
	summary::after { content: '+'; font-family: var(--font-body); font-size: 1.6rem; font-weight: 300; transition: transform 0.2s; }
	details[open] summary::after { transform: rotate(45deg); }
	details p { margin: 0 0 24px; color: var(--muted); max-width: 62ch; }
</style>
