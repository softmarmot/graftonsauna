<!--
	Page header. Pass `image` for a photo background that moves with the same
	parallax action as the homepage hero (see #lib/parallax.ts); without it the
	hero stays the plain cream band. `steam` adds the homepage hero's floating
	steam over the photo.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { parallax, slowVideo } from '#lib';
	import { t } from '#lib';
	import Steam from './Steam.svelte';

	export type HeroImage = {
		/** Image URLs for phones (~800px wide) and larger screens (~2000px wide). */
		small: string;
		large: string;
		/** Shown if the image fails to load, e.g. a local file under static/. */
		fallback?: string;
		/** CSS background-position, to keep the subject in frame when cropped. */
		position?: string;
		credit?: string;
		creditUrl?: string;
		/** Optional background video (MP4 URLs, tried in order). Plays on every
		 *  screen (see `smallVideo`); reduced-motion and Data Saver visitors see the still image. */
		video?: string[];
		/** Optional portrait clip for phones held upright (same rules as `video`). */
		smallVideo?: string[];
	};

	let {
		eyebrow = '',
		title = '',
		lead = '',
		image,
		steam = false,
		children
	}: { eyebrow?: string; title?: string; lead?: string; image?: HeroImage; steam?: boolean; children?: Snippet } = $props();

	// Decided after load, so visitors who asked for less motion or data never
	// download the video.
	let sources = $state<string[]>([]);
	onMount(() => {
		const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
		if (saveData || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
		const upright = matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
		sources = (upright && image?.smallVideo?.length ? image.smallVideo : image?.video) ?? [];
	});

	// iOS only autoplays a video that is muted as an attribute, and a video
	// added after load may need a nudge, so make sure of both.
	function autoplay(node: HTMLVideoElement) {
		node.muted = true;
		node.setAttribute('muted', '');
		node.play().catch(() => {});
	}

	const layers = (url: string) => (image?.fallback ? `url(${url}), url(${image.fallback})` : `url(${url})`);
</script>

<section class="page-hero" class:page-hero--image={image}>
	{#if image}
		<!-- Parallax: the photo moves at half the scroll speed, like the homepage hero. -->
		<div
			class="page-hero__bg"
			style:--bg-small={layers(image.small)}
			style:--bg-large={layers(image.large)}
			style:background-position={image.position}
			use:parallax={0.5}
			aria-hidden="true"
		>
			{#if sources.length}
				<video autoplay muted loop playsinline preload="auto" use:slowVideo use:autoplay>
					{#each sources as src}<source {src} type="video/mp4" />{/each}
				</video>
			{/if}
		</div>
	{/if}
	{#if steam}<Steam />{/if}
	<div class="container">
		{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
		{#if title}<h1>{title}</h1>{/if}
		{#if lead}<p class="lead">{lead}</p>{/if}
		{@render children?.()}
	</div>
	{#if image?.credit}
		<a class="page-hero__credit" href={image.creditUrl} target="_blank" rel="noopener">{image.video ? t().video : t().photo}: {image.credit}</a>
	{/if}
</section>

<style>
	.page-hero--image {
		position: relative; overflow: hidden;
		min-height: min(62vh, 560px);
		display: flex; align-items: center; justify-content: center;
		background: var(--green-deep); color: var(--cream); border-bottom: 0;
	}
	.page-hero__bg {
		position: absolute; left: 0; right: 0; top: 0; height: 100%; z-index: 0;
		background-image: var(--bg-large);
		background-size: cover; background-position: center;
		pointer-events: none; will-change: transform;
	}
	.page-hero__bg video { width: 100%; height: 100%; object-fit: cover; display: block; }
	/* Same green wash as the homepage hero, so the light text reads over any photo. */
	.page-hero--image::before {
		content: ''; position: absolute; inset: 0; z-index: 1;
		background: linear-gradient(180deg, rgba(20, 42, 31, 0.62), rgba(20, 42, 31, 0.45) 50%, rgba(20, 42, 31, 0.7));
	}
	.page-hero--image .container { position: relative; z-index: 2; }
	.page-hero--image :global(h1) { color: var(--cream); }
	.page-hero--image :global(.eyebrow) { color: #d9b48a; }
	.page-hero--image :global(.lead) { color: rgba(247, 243, 234, 0.88); }
	.page-hero--image :global(h1),
	.page-hero--image :global(.lead) { text-shadow: 0 1px 14px rgba(0, 0, 0, 0.45); }
	.page-hero--image :global(.lead a) { color: var(--cream); text-decoration-color: rgba(247, 243, 234, 0.6); }
	.page-hero__credit {
		position: absolute; right: 16px; bottom: 12px; z-index: 2;
		font-size: 0.7rem; letter-spacing: 0.06em; color: rgba(247, 243, 234, 0.7); text-decoration: none;
	}
	.page-hero__credit:hover { text-decoration: underline; }
	@media (max-width: 760px) {
		.page-hero--image { min-height: min(70vh, 520px); }
		.page-hero__bg { background-image: var(--bg-small); }
	}
</style>
