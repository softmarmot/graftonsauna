<script lang="ts">
	import { asset } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import PageHero from '#lib/components/PageHero.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { site, photos, backgrounds, pricing } from '#lib';
	import { t, href } from '#lib';

	const d = $derived(t());
	const a = $derived(d.about);

	// The lounge with its loungers: a wide shot on desktop, a tall one on phones.
	const hero = backgrounds.lounge;
	const gallery = $derived([
		{ photo: photos.saunaEntrance, alt: d.photos.sauna },
		{ photo: photos.loungers, alt: d.photos.loungers },
		{ photo: photos.loungeTv, alt: d.photos.loungeTv },
		{ photo: photos.changingRoom, alt: d.photos.changing },
		{ photo: photos.shower, alt: d.photos.shower },
		{ photo: photos.kitchen, alt: d.photos.kitchen },
	]);
</script>

<Seo title={a.seoTitle} description={a.seoDescription(site.name)} />

<PageHero image={hero} steam>
	<!-- The logo is the page heading: screen readers and search engines read "GRAFTON SAUNA". -->
	<h1 style="margin:0; font-size:1rem; line-height:1"><Logo size="lg" tone="light" /></h1>
	<p class="lead" style="margin-top:36px">{a.lead}</p>
</PageHero>

<section class="section">
	<div class="container grid-2">
		<div>
			<p class="eyebrow">{a.storyEyebrow}</p>
			<h2>{a.storyTitle}</h2>
			{#each a.story(site.name) as para}<p>{para}</p>{/each}
		</div>
		<Photo label={d.photos.lounge} src={asset('images/lounge.webp')} ratio="4 / 5" />
	</div>
</section>

<section class="section section--sand">
	<div class="container grid-2">
		<Photo label={d.photos.steam} tone="steam" src={photos.saunaGlassDoor.src} srcset={photos.saunaGlassDoor.srcset} ratio="4 / 3" />
		<div>
			<p class="eyebrow">{a.traditionEyebrow}</p>
			<h2>{a.traditionTitle}</h2>
			{#each a.tradition as para}<p>{para}</p>{/each}
		</div>
	</div>
</section>

<section class="section">
	<div class="container">
		<div class="section-head">
			<p class="eyebrow">{a.valuesEyebrow}</p>
			<h2>{a.valuesTitle}</h2>
		</div>
		<div class="values">
			{#each a.values as v, i}
				<div class="value">
					<span>{String(i + 1).padStart(2, '0')}</span>
					<h3>{v.t}</h3>
					<p>{v.d}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<section class="section section--cream">
	<div class="container grid-2">
		<div>
			<p class="eyebrow">{a.hireEyebrow}</p>
			<h2>{a.hireTitle}</h2>
			<p>{a.hireText(pricing)}</p>
			<a class="btn" href={href('/contact')}>{a.hireButton}</a>
		</div>
		<Photo label={d.photos.hotTubWater} tone="forest" src={photos.hotTubLights.src} srcset={photos.hotTubLights.srcset} ratio="4 / 3" />
	</div>
</section>

<section class="section section--sand">
	<div class="container">
		<div class="section-head">
			<p class="eyebrow">{a.gallery.eyebrow}</p>
			<h2>{a.gallery.title}</h2>
		</div>
		<div class="gallery">
			{#each gallery as g}
				<Photo label={g.alt} src={g.photo.src} srcset={g.photo.srcset} sizes="(max-width: 520px) 100vw, (max-width: 960px) 50vw, 33vw" ratio="4 / 3" />
			{/each}
		</div>
	</div>
</section>

<style>
	.values { display: grid; grid-template-columns: repeat(5, 1fr); gap: 28px; }
	.value { border-top: 2px solid var(--green); padding-top: 18px; }
	.value span { font-family: var(--font-head); color: var(--wood); font-variant-numeric: lining-nums; }
	.value h3 { margin: 4px 0 8px; }
	.value p { color: var(--muted); font-size: 0.95rem; }
	.gallery { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
	@media (max-width: 960px) { .values, .gallery { grid-template-columns: 1fr 1fr; } }
	@media (max-width: 520px) { .values, .gallery { grid-template-columns: 1fr; } }
</style>
