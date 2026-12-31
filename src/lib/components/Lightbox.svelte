<!--
	Full-screen photo viewer for a gallery. Open it with `open(i)` (bind:this).
	- Arrows, swipe or the ← → keys move between photos; Esc or ✕ closes.
	- Tap or click a photo to zoom to full size, then drag/scroll to look around;
	  tap again to fit. Phones can also pinch-zoom.
	Built on <dialog>, so focus, Esc and the backdrop are handled by the browser.
-->
<script lang="ts">
	import { t } from '#lib';

	export type LightboxItem = { src: string; srcset: string; alt: string };
	let { items }: { items: LightboxItem[] } = $props();

	const d = $derived(t());
	let dialog: HTMLDialogElement;
	let stage = $state<HTMLDivElement>();
	let index = $state(0);
	let zoomed = $state(false);
	const item = $derived(items[index]);

	export function open(i: number) {
		index = i;
		zoomed = false;
		dialog.showModal();
		document.documentElement.style.overflow = 'hidden';
	}
	function onclose() {
		document.documentElement.style.overflow = '';
	}
	function go(step: number) {
		index = (index + step + items.length) % items.length;
		zoomed = false;
	}

	// Zoom in around the point that was tapped, so that spot stays under the finger.
	async function toggleZoom(e: MouseEvent) {
		const img = e.currentTarget as HTMLImageElement;
		if (zoomed) return void (zoomed = false);
		const r = img.getBoundingClientRect();
		const fx = (e.clientX - r.left) / r.width;
		const fy = (e.clientY - r.top) / r.height;
		zoomed = true;
		await new Promise(requestAnimationFrame);
		if (!stage) return;
		stage.scrollLeft = fx * stage.scrollWidth - stage.clientWidth / 2;
		stage.scrollTop = fy * stage.scrollHeight - stage.clientHeight / 2;
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowLeft') go(-1);
		else if (e.key === 'ArrowRight') go(1);
	}

	// One-finger horizontal swipe changes photo (not while zoomed or pinching).
	let startX = 0, startY = 0, tracking = false;
	function ontouchstart(e: TouchEvent) {
		tracking = !zoomed && e.touches.length === 1 && (window.visualViewport?.scale ?? 1) <= 1.01;
		startX = e.touches[0].clientX; startY = e.touches[0].clientY;
	}
	function ontouchend(e: TouchEvent) {
		if (!tracking) return;
		tracking = false;
		const dx = e.changedTouches[0].clientX - startX;
		const dy = e.changedTouches[0].clientY - startY;
		if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
	}
</script>

<dialog
	class="lightbox"
	bind:this={dialog}
	{onclose}
	{onkeydown}
	{ontouchstart}
	{ontouchend}
	aria-label={item?.alt}
	onclick={(e) => { if (e.target === e.currentTarget || e.target === stage) dialog.close(); }}
>
	{#if item}
		<div class="lightbox__stage" class:zoomed bind:this={stage}>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<img
				src={item.src}
				srcset={item.srcset}
				sizes={zoomed ? '2000px' : '100vw'}
				alt={item.alt}
				onclick={toggleZoom}
				title={zoomed ? d.lightbox.zoomOut : d.lightbox.zoomIn}
			/>
		</div>
		<p class="lightbox__caption"><span>{index + 1} / {items.length}</span> {item.alt}</p>
		<button class="lightbox__btn lightbox__close" onclick={() => dialog.close()} aria-label={d.lightbox.close}>✕</button>
		{#if items.length > 1}
			<button class="lightbox__btn lightbox__prev" onclick={() => go(-1)} aria-label={d.lightbox.prev}>‹</button>
			<button class="lightbox__btn lightbox__next" onclick={() => go(1)} aria-label={d.lightbox.next}>›</button>
		{/if}
	{/if}
</dialog>

<style>
	.lightbox {
		width: 100vw; height: 100dvh; max-width: none; max-height: none;
		margin: 0; padding: 0; border: 0;
		background: rgba(12, 22, 17, 0.96); color: var(--cream);
		overflow: hidden;
	}
	.lightbox::backdrop { background: rgba(12, 22, 17, 0.96); }
	.lightbox[open] { animation: lightbox-in 0.25s ease both; }
	@keyframes lightbox-in { from { opacity: 0; } }
	@media (prefers-reduced-motion: reduce) { .lightbox[open] { animation: none; } }

	.lightbox__stage {
		position: absolute; inset: 0 0 56px;
		display: flex; align-items: center; justify-content: center;
		padding: 56px 64px 0;
		touch-action: pan-x pan-y pinch-zoom;
	}
	.lightbox__stage img {
		max-width: 100%; max-height: 100%; object-fit: contain;
		border-radius: 4px; cursor: zoom-in; user-select: none;
	}
	/* Zoomed: the photo at full size; scroll or drag to look around. */
	.lightbox__stage.zoomed { display: block; overflow: auto; padding: 0; inset: 0; }
	.lightbox__stage.zoomed img { max-width: none; max-height: none; width: 2000px; border-radius: 0; cursor: zoom-out; }

	.lightbox__caption {
		position: absolute; left: 0; right: 0; bottom: 0; height: 56px; margin: 0;
		display: flex; align-items: center; justify-content: center; gap: 12px;
		padding: 0 16px; font-size: 0.9rem; text-align: center; color: rgba(247, 243, 234, 0.85);
	}
	.lightbox__caption span { color: #d9b48a; font-variant-numeric: lining-nums tabular-nums; white-space: nowrap; }
	.zoomed ~ .lightbox__caption { display: none; }

	.lightbox__btn {
		position: absolute; z-index: 1;
		width: 48px; height: 48px; border-radius: 50%; border: 0;
		background: rgba(20, 42, 31, 0.7); color: var(--cream);
		font-size: 1.6rem; line-height: 1; cursor: pointer;
		display: grid; place-items: center;
	}
	.lightbox__btn:hover, .lightbox__btn:focus-visible { background: rgba(20, 42, 31, 0.95); }
	.lightbox__close { top: 12px; right: 12px; font-size: 1.2rem; }
	.lightbox__prev { left: 12px; top: 50%; translate: 0 -50%; font-size: 2.2rem; }
	.lightbox__next { right: 12px; top: 50%; translate: 0 -50%; font-size: 2.2rem; }
	/* Phones: arrows sit low, out of the way of the photo (swipe works too). */
	@media (max-width: 760px) {
		.lightbox__stage { padding: 64px 8px 0; }
		.lightbox__prev, .lightbox__next { top: auto; bottom: 64px; translate: none; }
	}
</style>
