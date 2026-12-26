<script lang="ts">
	import { t } from '#lib';
	const o = $derived(t().open247);
</script>

<div class="hours">
	<p class="hours__title">{o.title}</p>
	<p class="hours__note">{o.note}</p>
</div>

<style>
	.hours { padding: 14px 0; border-bottom: 1px solid var(--line); }
	.hours p { margin: 0; }
	.hours__title { font-family: var(--font-head); font-size: 2rem; color: var(--green); font-variant-numeric: lining-nums; }
	.hours__note { margin-top: 6px; font-size: 1.05rem; }
</style>
