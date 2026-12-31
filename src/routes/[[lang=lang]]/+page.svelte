<script lang="ts">
	import { asset } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import SessionCards from '#lib/components/SessionCards.svelte';
	import Hours from '#lib/components/Hours.svelte';
	import Steam from '#lib/components/Steam.svelte';
	import { site, booking, bookHref, bookAttrs, mapUrl, heroClips, parallax, slowVideo, VIDEO_SPEED, photos, backgrounds, pricing } from '#lib';
	import { t, href } from '#lib';
	import MapEmbed from '#lib/components/MapEmbed.svelte';

	const d = $derived(t());
	const h = $derived(d.home);
	const features = $derived([
		{ ...h.features.heat, tone: 'ember', photo: { src: asset('images/sauna-heater-800.webp'), srcset: `${asset('images/sauna-heater-800.webp')} 800w, ${asset('images/sauna-heater-1200.webp')} 1200w, ${asset('images/sauna-heater-1600.webp')} 1600w` }, alt: d.photos.heater },
		{ ...h.features.bucket, tone: 'water', photo: photos.bucket, alt: d.photos.woodenBucket },
		{ ...h.features.jacuzzi, tone: 'forest', photo: { src: asset('images/hot-tub-800.webp'), srcset: `${asset('images/hot-tub-800.webp')} 800w, ${asset('images/hot-tub-1200.webp')} 1200w, ${asset('images/hot-tub-1600.webp')} 1600w` }, alt: d.photos.hotTub },
		{ ...h.features.food, tone: 'wood', src: 'images/menu/khachapuri.jpg' }
	] as const);

	// A different clip on every open or refresh: the next one after the last visit's.
	// When a clip ends, the next one plays, so all three run one after another.
	// Chosen in the browser, so until then the hero shows plain green.
	let clipIndex = $state<number | null>(null);
	const clip = $derived(clipIndex === null ? null : heroClips[clipIndex]);

	// Crossfade: about a second before a clip ends, the next one starts on top of it at
	// opacity 0 and fades in; once it is fully shown the old one is removed. Clips play at
	// VIDEO_SPEED, so the remaining media time is converted to real seconds.
	const FADE = 1; // seconds, keep in step with the CSS transition below
	type Layer = { id: number; clip: number; shown: boolean; handedOff: boolean };
	let layers = $state<Layer[]>([]);
	let layerId = 0;
	$effect(() => {
		if (clipIndex !== null && layers.length === 0) layers = [{ id: layerId++, clip: clipIndex, shown: true, handedOff: false }];
	});
	function onTime(layer: Layer, v: HTMLVideoElement) {
		if (layer.handedOff || !v.duration || (v.duration - v.currentTime) / VIDEO_SPEED > FADE) return;
		layer.handedOff = true;
		layers.push({ id: layerId++, clip: (layer.clip + 1) % heroClips.length, shown: false, handedOff: false });
	}
	// Drop every layer under the one that just finished fading in.
	const settle = (layer: Layer) => (layers = layers.slice(layers.findIndex((l) => l.id === layer.id)));
	$effect(() => {
		let i = 0;
		try {
			const last = localStorage.getItem('heroClip');
			if (last !== null) i = ((parseInt(last, 10) || 0) + 1) % heroClips.length;
			localStorage.setItem('heroClip', String(i));
		} catch {
			i = Math.floor(Math.random() * heroClips.length);
		}
		clipIndex = i;
	});

	// The video only loads in the browser, and never for visitors who prefer reduced motion
	// (they get the still poster instead).
	let showVideo = $state(false);
	$effect(() => {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		const sync = () => (showVideo = !reduce.matches);
		sync();
		reduce.addEventListener('change', sync);
		return () => reduce.removeEventListener('change', sync);
	});

</script>

<Seo title={h.seoTitle} />

<section class="hero">
	<!-- Parallax video: moves at half the scroll speed, like the ritual band. -->
	<div class="hero__media" style:--poster={clip ? `url(${clip.poster})` : null} style:--poster-tall={clip ? `url(${clip.posterTall})` : null} use:parallax={0.5} aria-hidden="true">
		{#if showVideo && clip}
			{#each layers as layer (layer.id)}
				<video
					autoplay muted playsinline preload="auto" use:slowVideo
					class:shown={layer.shown}
					onplaying={() => (layer.shown = true)}
					ontimeupdate={(e) => onTime(layer, e.currentTarget)}
					ontransitionend={() => settle(layer)}
				>
					{#each heroClips[layer.clip].sources as { src, media }}<source {src} {media} type="video/mp4" />{/each}
				</video>
			{/each}
		{/if}
	</div>
	<!-- Soft steam drifting up over the video. Pure CSS, decorative only. -->
	<div class="hero__steam"><Steam /></div>
	<div class="container hero__inner">
		<p class="eyebrow eyebrow--light">{h.eyebrow}</p>
		<h1>{h.title[0]}<br />{h.title[1]}</h1>
		<p class="hero__lead">{h.lead(pricing)}</p>
		<div class="btn-row">
			<a class="btn btn--light" href={bookHref} {...bookAttrs}>{h.bookSession}</a>
			{#if booking.giftCardUrl}
				<a class="btn btn--ghost-light" href={booking.giftCardUrl}>{h.giftCard}</a>
			{/if}
		</div>
	</div>
</section>

<section class="section">
	<div class="container">
		<div class="section-head">
			<p class="eyebrow">{h.sessionsEyebrow}</p>
			<h2>{h.sessionsTitle}</h2>
			<p class="lead">{d.pricingSummary(pricing)}</p>
		</div>
		<SessionCards />
	</div>
</section>

<section class="section section--sand">
	<div class="container grid-2">
		<Photo label={d.photos.saunaRoom} src={asset('images/sauna-room-1600.webp')} srcset={`${asset('images/sauna-room-1200.webp')} 1200w, ${asset('images/sauna-room-1600.webp')} 1600w, ${asset('images/sauna-room-2400.webp')} 2400w`} ratio="4 / 5" />
		<div>
			<p class="eyebrow">{h.houseEyebrow}</p>
			<h2>{h.houseTitle}</h2>
			<p class="lead">{h.houseLead(site.name)}</p>
			<p>{h.houseText}</p>
			<div class="btn-row"><a class="btn btn--ghost" href={href('/about')}>{h.ourStory}</a><a class="btn btn--ghost" href={href('/services')}>{h.allServices}</a></div>
		</div>
	</div>
</section>

<section class="section">
	<div class="container">
		<div class="section-head">
			<p class="eyebrow">{h.includedEyebrow}</p>
			<h2>{h.includedTitle}</h2>
		</div>
		<div class="grid-4">
			{#each features as f}
				<article class="feature">
					{#if 'photo' in f}
						<Photo label={f.alt} tone={f.tone} src={f.photo.src} srcset={f.photo.srcset} sizes="(max-width: 760px) 100vw, 25vw" ratio="3 / 4" />
					{:else}
						<Photo label={f.title} tone={f.tone} src={asset(f.src)} ratio="3 / 4" />
					{/if}
					<h3>{f.title}</h3>
					<p>{f.text}</p>
				</article>
			{/each}
		</div>
	</div>
</section>

<section class="section section--dark ritual-band">
	<!-- Parallax: the photo moves at half the scroll speed of the content. -->
	<div
		class="ritual-band__bg"
		style:--bg-small="url({backgrounds.saunaBenches.small})"
		style:--bg-large="url({backgrounds.saunaBenches.large})"
		style:--bg-xlarge="url({backgrounds.saunaBenches.xlarge})"
		use:parallax={0.5}
		aria-hidden="true"
	></div>
	<div class="container ritual-band__inner">
		<div class="section-head">
			<p class="eyebrow eyebrow--light">{h.ritualEyebrow}</p>
			<h2>{h.ritualTitle}</h2>
		</div>
		<ol class="ritual">
			{#each h.ritual as r, i}
				<li><span>{String(i + 1).padStart(2, '0')}</span><h3>{r.t}</h3><p>{r.d}</p></li>
			{/each}
		</ol>
	</div>
</section>

<section class="section">
	<div class="container grid-2">
		<div>
			<p class="eyebrow">{h.hoursEyebrow}</p>
			<h2>{h.hoursTitle}</h2>
			<Hours />
		</div>
		<div>
			<div class="visit__card">
				<h3>{h.visitTitle}</h3>
				<p>{site.address[0]}<br />{site.address[1]}</p>
				<p>{h.parking}</p>
				<a class="btn" href={mapUrl()} target="_blank" rel="noopener">{d.getDirections}</a>
			</div>
		</div>
	</div>
</section>

<MapEmbed />

<style>
	.hero { position: relative; overflow: hidden; min-height: min(86vh, 760px); display: flex; align-items: center; color: var(--cream); background: var(--green-deep); }
	.hero__media {
		position: absolute; left: 0; right: 0; top: 0; height: 100%; z-index: 0;
		background: var(--green-deep) var(--poster) center / cover no-repeat;
		pointer-events: none; will-change: transform;
	}
	.hero__media video {
		position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block;
		opacity: 0; transition: opacity 1s ease;
	}
	.hero__media video.shown { opacity: 1; }
	/* Same even wash as the other pages' headers (PageHero), so the text reads
	   over any frame while the whole video stays visible. */
	.hero::before {
		content: ''; position: absolute; inset: 0; z-index: 1;
		background: linear-gradient(180deg, rgba(20, 42, 31, 0.62), rgba(20, 42, 31, 0.45) 50%, rgba(20, 42, 31, 0.7));
	}
	.hero h1, .hero__lead { text-shadow: 0 1px 14px rgba(0, 0, 0, 0.4); }
	.hero__inner { position: relative; z-index: 2; padding: 100px 0; }
	/* Headline, lead and buttons arrive one after another on load. */
	.hero__inner > * { animation: rise-in 1s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
	.hero__inner > :nth-child(2) { animation-delay: 0.12s; }
	.hero__inner > :nth-child(3) { animation-delay: 0.26s; }
	.hero__inner > :nth-child(4) { animation-delay: 0.4s; }
	@media (prefers-reduced-motion: reduce) {
		.hero__inner > * { animation: none; }
	}
	.hero h1 { color: var(--cream); max-width: 14ch; }
	/* Ukrainian and Russian headlines are longer: let each line of the title stay whole. */
	:global(html:not([lang='en'])) .hero h1 { max-width: 20ch; }
	.hero__lead { font-size: 1.2rem; max-width: 520px; color: rgba(247, 243, 234, 0.85); margin-bottom: 32px; }
	/* Phones: the video fills the whole header, like on desktop. Upright phones
	   get a portrait crop of each clip (see heroClips), so the scene isn't cut to a sliver. */
	@media (max-width: 760px) {
		.hero { min-height: min(86vh, 700px); }
		.hero__inner { padding: 72px 0; }
		.hero h1 { max-width: none; }
	}
	@media (max-width: 760px) and (orientation: portrait) {
		.hero__media { background-image: var(--poster-tall); }
	}
	.feature h3 { margin-top: 20px; }
	.feature p { color: var(--muted); font-size: 0.97rem; }
	/* Parallax band. The image layer is moved by the parallax action
	   (transform-based, so it works on iOS too) and clipped to the section. */
	.ritual-band {
		position: relative;
		overflow: hidden;
		min-height: 85vh;
		display: flex; align-items: center;
		padding: clamp(110px, 16vw, 200px) 0;
	}
	.ritual-band__bg {
		position: absolute; left: 0; right: 0; top: 0; height: 100%; z-index: 0;
		background-size: cover, cover; background-position: center, center;
		background-image: var(--bg-large);
		pointer-events: none; will-change: transform;
	}
	/* Phones get a tall crop of the benches; big screens a sharper file. */
	@media (max-width: 760px) { .ritual-band__bg { background-image: var(--bg-small); } }
	@media (min-width: 2000px) { .ritual-band__bg { background-image: var(--bg-xlarge); } }
	.ritual-band::before {
		content: ''; position: absolute; inset: 0; z-index: 1;
		background: linear-gradient(180deg, rgba(20, 42, 31, 0.6), rgba(20, 42, 31, 0.3) 45%, rgba(20, 42, 31, 0.65));
	}
	.ritual-band__inner { position: relative; z-index: 2; width: min(var(--container), 100% - 40px); }
	.ritual-band :global(h2), .ritual-band :global(h3), .ritual-band p { text-shadow: 0 1px 12px rgba(0, 0, 0, 0.45); }
	.ritual { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px; }
	.ritual li { border-top: 1px solid rgba(247, 243, 234, 0.3); padding-top: 22px; }
	.ritual span { font-family: var(--font-head); font-size: 1rem; color: #d9b48a; letter-spacing: 0.1em; font-variant-numeric: lining-nums; }
	.ritual h3 { font-size: 2.2rem; margin: 6px 0 8px; }
	.ritual p { color: rgba(247, 243, 234, 0.78); margin: 0; }
	@media (max-width: 860px) { .ritual { grid-template-columns: 1fr 1fr; } }
	@media (max-width: 480px) { .ritual { grid-template-columns: 1fr; } }
	.note { margin-top: 20px; color: var(--muted); }
	.visit__card { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 36px; }
</style>
