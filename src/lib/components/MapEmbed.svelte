<!--
	Full-width Google Maps band for the location in src/lib/site.svelte.ts (no API key).
	Spans the whole viewport, edge to edge, like a section of its own. The map
	moves with the same parallax as the page headers and stays fully interactive;
	a fixed "Get directions" button sits in its corner.
-->
<script lang="ts">
	import { site, mapEmbedUrl, mapUrl, parallax } from '#lib';
	import { t } from '#lib';
	const d = $derived(t());
</script>

<section class="map" aria-label={d.map.label}>
	<div class="map__layer" use:parallax={0.5}>
		<iframe
			src={mapEmbedUrl()}
			title={d.map.title(site.name)}
			loading="lazy"
			referrerpolicy="no-referrer-when-downgrade"
			allowfullscreen
		></iframe>
	</div>
	<!-- The parallax layer is taller than the band, so Google's own place card
	     (with its Directions link) sits outside the visible area. This button
	     stays put in the band's corner instead. -->
	<a class="btn btn--light map__directions" href={mapUrl()} target="_blank" rel="noopener">{d.getDirections}</a>
</section>

<style>
	.map { position: relative; overflow: hidden; width: 100%; height: clamp(320px, 45vw, 520px); background: var(--sand); }
	.map__layer { position: absolute; left: 0; right: 0; top: 0; height: 100%; will-change: transform; }
	.map__directions {
		position: absolute; left: 16px; top: 16px; z-index: 1;
		padding: 11px 22px; box-shadow: 0 6px 18px -8px rgba(20, 42, 31, 0.45);
	}
	.map iframe { display: block; width: 100%; height: 100%; border: 0; filter: grayscale(0.35) contrast(1.05); }
</style>
