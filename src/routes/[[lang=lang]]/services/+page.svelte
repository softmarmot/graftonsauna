<script lang="ts">
	import { asset } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import PageHero from '#lib/components/PageHero.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import SessionCards from '#lib/components/SessionCards.svelte';
	import { booking, bookHref, bookAttrs, photos, clientVideos, pricing } from '#lib';
	import { t, lang } from '#lib';

	const d = $derived(t());
	const s = $derived(d.services);
	const look = [
		{ tone: 'wood', photo: photos.saunaBenchesHeater, alt: 'rusticSauna' },
		{ tone: 'forest', photo: photos.hotTubLights, alt: 'hotTubSnow' },
	] as const;
	const details = $derived(s.details(pricing).map((x, i) => ({ ...x, ...look[i], alt: d.photos[look[i].alt] })));
	// Square's service description is in English; other languages show their own text.
	const description = $derived(lang() === 'en' ? pricing.description || d.serviceDescription(pricing) : d.serviceDescription(pricing));

	// Header video of the sauna room, moved with the homepage parallax.
	const hero = { ...clientVideos.sauna, fallback: asset('images/parallax-sauna.jpg') };
</script>

<Seo title={s.seoTitle} description={s.seoDescription(pricing)} />

<PageHero image={hero} eyebrow={s.eyebrow} title={s.title} lead={s.lead}>
	<div class="btn-row hero-cta"><a class="btn btn--light" href={bookHref} {...bookAttrs}>{d.bookNow}</a></div>
</PageHero>

<section class="section">
	<div class="container"><SessionCards /></div>
	{#if description}
		<div class="container good-to-know">
			<p class="eyebrow">{s.goodToKnow}</p>
			<p>{description}</p>
		</div>
	{/if}
</section>

{#each details as x, i}
	<section class="section" class:section--sand={i % 2 === 0}>
		<div class="container grid-2" class:flip={i % 2 === 1}>
			<Photo label={x.alt} tone={x.tone} src={x.photo.src} srcset={x.photo.srcset} ratio="4 / 3" />
			<div>
				<h2>{x.t}</h2>
				{#each x.p as para}<p>{para}</p>{/each}
				<a class="btn btn--ghost" href={bookHref} {...bookAttrs}>{d.book}</a>
			</div>
		</div>
	</section>
{/each}

{#if booking.giftCardUrl}
<section class="section">
	<div class="container section-head" style="margin-bottom:0">
		<p class="eyebrow">{s.giftEyebrow}</p>
		<h2>{s.giftTitle}</h2>
		<p class="lead">{s.giftLead}</p>
		<a class="btn" href={booking.giftCardUrl}>{s.giftButton}</a>
	</div>
</section>
{/if}

<style>
	.hero-cta { justify-content: center; margin-top: 28px; }
	.good-to-know { max-width: 760px; margin-top: 48px; text-align: center; }
	.good-to-know p:last-child { color: var(--muted); }
	@media (min-width: 761px) { .flip > :global(:first-child) { order: 2; } }
</style>
