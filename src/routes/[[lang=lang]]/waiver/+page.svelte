<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import PageHero from '#lib/components/PageHero.svelte';
	import Waiver from '#lib/components/Waiver.svelte';
	import { t } from '#lib';
	const W = $derived(t().waiver);
</script>

<Seo title={W.seoTitle} description={W.seoDescription} />

<PageHero eyebrow={W.eyebrow} title={W.title} />

<section class="section">
	<div class="container narrow waiver-page">
		<Waiver heading={false} />
		<p><a class="btn" href="#book">{W.backToBooking}</a></p>
	</div>
</section>

<style>
	.waiver-page { margin-inline: auto; max-width: 70ch; }
</style>
