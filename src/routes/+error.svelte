<script lang="ts">
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { t, href } from '#lib';
	const d = $derived(t().error);
</script>

<Seo title={page.status === 404 ? d.notFoundTitle : d.otherTitle} />

<section class="page-hero">
	<div class="container">
		<p class="eyebrow">{page.status}</p>
		<h1>{page.status === 404 ? d.notFoundHeading : d.otherTitle}</h1>
		<p class="lead">{d.lead}</p>
		<p style="margin-top:28px"><a class="btn" href={href('/')}>{d.home}</a></p>
	</div>
</section>
