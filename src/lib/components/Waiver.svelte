<!-- The waiver's text, in the page's language. Used by the booking form and the /waiver page. -->
<script lang="ts">
	import { site, t, waiverVersion } from '#lib';
	let { heading = true }: { heading?: boolean } = $props();
	const W = $derived(t().waiver);
	const date = $derived(
		new Intl.DateTimeFormat(t().locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(waiverVersion)),
	);
</script>

<div class="waiver">
	{#if heading}<p class="waiver__title">{W.title}</p>{/if}
	<p class="waiver__meta">{W.updated(date)}{#if W.englishCounts} · {W.englishCounts}{/if}</p>
	<p class="waiver__intro">{W.intro(site.name)}</p>
	{#each W.sections(site.name) as s}
		<p class="waiver__h">{s.h}</p>
		{#each s.p as para}<p>{para}</p>{/each}
	{/each}
</div>

<style>
	.waiver p { margin: 0 0 10px; }
	.waiver__title { font-family: var(--font-head); font-size: 1.3rem; color: var(--green) !important; line-height: 1.2; }
	.waiver__meta { font-size: 0.85rem; color: var(--muted) !important; }
	.waiver__intro { font-weight: 600; }
	.waiver__h { font-weight: 600; color: var(--green) !important; margin-top: 16px !important; }
</style>
