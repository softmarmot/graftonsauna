<!--
	Full-width Google Maps band for the location in src/lib/site.svelte.ts (no API key).
	Spans the whole viewport, edge to edge, like a section of its own.
	Google sets cookies when the map loads, so it waits for cookie consent
	(src/lib/consent.svelte.ts); until then a placeholder offers to load it.
-->
<script lang="ts">
	import { site, mapEmbedUrl, mapUrl, embedsAllowed, setConsent } from '#lib';
</script>

<section class="map" aria-label="Map">
	{#if embedsAllowed()}
		<iframe
			src={mapEmbedUrl()}
			title="Map showing {site.name}"
			loading="lazy"
			referrerpolicy="no-referrer-when-downgrade"
			allowfullscreen
		></iframe>
	{:else}
		<div class="map__ph">
			<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
			<p class="map__addr">{site.address[0]}, {site.address[1]}</p>
			<p class="map__note">The map is provided by Google, which sets cookies when it loads.</p>
			<div class="btn-row">
				<button type="button" class="btn" onclick={() => setConsent('accepted')}>Show the map</button>
				<a class="btn btn--ghost" href={mapUrl()} target="_blank" rel="noopener">Open in Google Maps</a>
			</div>
		</div>
	{/if}
</section>

<style>
	.map { width: 100%; height: clamp(320px, 45vw, 520px); background: var(--sand); }
	.map iframe { display: block; width: 100%; height: 100%; border: 0; filter: grayscale(0.35) contrast(1.05); }
	.map__ph { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 4px; padding: 32px 20px; color: var(--green); }
	.map__addr { font-family: var(--font-head); font-size: 1.6rem; line-height: 1.2; margin: 8px 0 0; }
	.map__note { color: var(--muted); font-size: 0.95rem; margin-bottom: 18px; }
	.map__ph .btn-row { justify-content: center; }
</style>
