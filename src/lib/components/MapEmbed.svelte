<!--
	Full-width Google Maps band for the location in src/lib/site.svelte.ts (no API key).
	Spans the whole viewport, edge to edge, like a section of its own. The map
	moves with the same parallax as the page headers and stays fully interactive.
-->
<script lang="ts">
	import { site, mapEmbedUrl, parallax } from '#lib';
</script>

<section class="map" aria-label="Map">
	<div class="map__layer" use:parallax={0.5}>
		<iframe
			src={mapEmbedUrl()}
			title="Map showing {site.name}"
			loading="lazy"
			referrerpolicy="no-referrer-when-downgrade"
			allowfullscreen
		></iframe>
	</div>
</section>

<style>
	.map { position: relative; overflow: hidden; width: 100%; height: clamp(320px, 45vw, 520px); background: var(--sand); }
	.map__layer { position: absolute; left: 0; right: 0; top: 0; height: 100%; will-change: transform; }
	.map iframe { display: block; width: 100%; height: 100%; border: 0; filter: grayscale(0.35) contrast(1.05); }
</style>
