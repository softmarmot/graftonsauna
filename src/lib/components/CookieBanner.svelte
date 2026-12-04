<!--
	Cookie consent banner. Shown on the first visit and again from "Cookie settings" in
	the footer. Accept lets third-party embeds (Google Maps, Square's booking frame) load;
	Reject keeps them off. The choice lives in src/lib/consent.svelte.ts.
-->
<script lang="ts">
	import { consent, setConsent } from '#lib';
</script>

{#if consent.ready && consent.open}
	<div class="cookie" role="dialog" aria-modal="false" aria-labelledby="cookie-title" aria-describedby="cookie-text">
		<div class="cookie__inner">
			<div class="cookie__text">
				<p class="cookie__title" id="cookie-title">Cookies</p>
				<p id="cookie-text">
					We don't use tracking or analytics cookies. The map on our site comes from Google, which
					may set its own cookies when it loads. Allow it?
				</p>
			</div>
			<div class="cookie__actions">
				<button type="button" class="btn btn--ghost" onclick={() => setConsent('rejected')}>Reject</button>
				<button type="button" class="btn" onclick={() => setConsent('accepted')}>Accept</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.cookie {
		position: fixed; z-index: 60; left: 50%; bottom: 20px; transform: translateX(-50%);
		width: min(760px, 100% - 32px);
		background: var(--paper); color: var(--ink);
		border: 1px solid var(--line); border-radius: var(--radius);
		box-shadow: 0 18px 48px -20px rgba(20, 42, 31, 0.45);
		animation: cookie-in 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.cookie__inner { display: flex; align-items: center; gap: 28px; padding: 22px 26px; }
	.cookie__title { font-family: var(--font-head); font-size: 1.45rem; color: var(--green); line-height: 1.1; margin: 0 0 4px; }
	.cookie__text p:last-child { margin: 0; font-size: 0.95rem; color: var(--muted); }
	.cookie__actions { display: flex; gap: 10px; flex: none; }
	.cookie__actions .btn { padding: 11px 22px; }
	@media (max-width: 640px) {
		.cookie { bottom: 16px; }
		.cookie__inner { flex-direction: column; align-items: stretch; gap: 16px; padding: 20px; }
		.cookie__actions .btn { flex: 1; }
	}
	@keyframes cookie-in { from { opacity: 0; transform: translate(-50%, 16px); } }
	@media (prefers-reduced-motion: reduce) { .cookie { animation: none; } }
</style>
