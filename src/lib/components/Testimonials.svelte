<!--
	Guest reviews. Not on any page for now: Mykyta asked (Dec 30 2026) not to publish
	the sample quotes. Put real guest reviews in i18n `testimonials` before adding
	<Testimonials /> back to a page.
-->
<script lang="ts">
	import { t } from '#lib';
	const d = $derived(t().testimonials);
	let { tone = 'sand' }: { tone?: 'sand' | 'plain' } = $props();
</script>

<section class="section" class:section--sand={tone === 'sand'}>
	<div class="container">
		<div class="section-head">
			<p class="eyebrow">{d.eyebrow}</p>
			<h2>{d.title}</h2>
		</div>
		<div class="grid-3">
			{#each d.items as q}
				<figure class="quote">
					<span class="quote__mark" aria-hidden="true">“</span>
					<blockquote>{q.quote}</blockquote>
					<figcaption>{q.name}</figcaption>
				</figure>
			{/each}
		</div>
	</div>
</section>

<style>
	.quote { margin: 0; padding: 32px; background: var(--paper); border-radius: var(--radius); border: 1px solid var(--line); }
	.quote__mark { font-family: var(--font-head); font-size: 4rem; line-height: 0.6; color: var(--wood); display: block; }
	.quote blockquote { margin: 12px 0 20px; font-family: var(--font-head); font-size: 1.4rem; line-height: 1.35; color: var(--green); }
	.quote figcaption { font-size: 0.8rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--muted); }
</style>
