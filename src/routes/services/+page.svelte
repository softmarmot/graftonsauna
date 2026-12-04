<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import PageHero from '#lib/components/PageHero.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import SessionCards from '#lib/components/SessionCards.svelte';
	import { booking, bookHref, bookAttrs, photos, pricing } from '#lib';

	const details = $derived([
		{ t: 'Private Sauna', tone: 'wood', photo: photos.rusticSauna, p: [`The whole room for your group of up to ${pricing.maxGuests}. The heater is switched on before you arrive, so the room is fully hot from your first minute.`, `${pricing.lengths.map((l) => `${l.hours} hours $${l.price}`).join(' · ')}. The price covers up to ${pricing.includedGuests} guests; each extra guest is $${pricing.extraGuest}.`] },
		{ t: 'Sauna & Jacuzzi', tone: 'forest', photo: photos.hotTubSnow, p: ['Everything in the private session, plus our hot jacuzzi. Warm water after the cold bucket is the best part of the evening.', `Add the hot jacuzzi to any booking for $${pricing.jacuzzi}.`] },
	] as const);
</script>

<Seo title="Services" description="Private sauna sessions for up to 8 guests, with an optional hot jacuzzi." />

<PageHero eyebrow="Services & pricing" title="Sauna sessions" lead="Every booking is the whole room: the sauna, the shock bucket, water and tea, and the hot jacuzzi if you add it.">
	<div class="btn-row hero-cta"><a class="btn" href={bookHref} {...bookAttrs}>Book now</a></div>
</PageHero>

<section class="section">
	<div class="container"><SessionCards /></div>
	{#if pricing.description}
		<div class="container good-to-know">
			<p class="eyebrow">Good to know</p>
			<p>{pricing.description}</p>
		</div>
	{/if}
</section>

{#each details as d, i}
	<section class="section" class:section--sand={i % 2 === 0}>
		<div class="container grid-2" class:flip={i % 2 === 1}>
			<Photo label={d.photo.alt} tone={d.tone} src={d.photo.src} srcset={d.photo.srcset} ratio="4 / 3" />
			<div>
				<h2>{d.t}</h2>
				{#each d.p as para}<p>{para}</p>{/each}
				<a class="btn btn--ghost" href={bookHref} {...bookAttrs}>Book</a>
			</div>
		</div>
	</section>
{/each}

{#if booking.giftCardUrl}
<section class="section">
	<div class="container section-head" style="margin-bottom:0">
		<p class="eyebrow">Gift cards</p>
		<h2>Give someone a sauna</h2>
		<p class="lead">Square eGift cards in any amount, delivered by email.</p>
		<a class="btn" href={booking.giftCardUrl}>Buy a gift card</a>
	</div>
</section>
{/if}

<style>
	.hero-cta { justify-content: center; margin-top: 28px; }
	.good-to-know { max-width: 760px; margin-top: 48px; text-align: center; }
	.good-to-know p:last-child { color: var(--muted); }
	@media (min-width: 761px) { .flip > :global(:first-child) { order: 2; } }
</style>
