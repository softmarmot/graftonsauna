<!--
	Booking area. Shows our own booking form when `booking.form` is on (see worker/).
	Otherwise embeds Square's booking page for the sauna service when `booking.serviceUrl`
	is set in src/lib/site.svelte.ts (guests skip the "pick a service" step), else the Square
	Appointments widget when `booking.widgetScriptSrc` is set, otherwise a placeholder.
	Square's widget script writes its iframe in place with document.write, so it is
	loaded inside a sandboxed srcdoc iframe; that works on client-side navigation too.
-->
<script lang="ts">
	import { booking, site } from '#lib';
	import { t } from '#lib';
	import BookingForm from './BookingForm.svelte';
	let { title, intro }: { title?: string; intro?: string } = $props();
	const d = $derived(t().slot);

	const widgetDoc = booking.widgetScriptSrc
		? `<!doctype html><html><body style="margin:0"><script src="${booking.widgetScriptSrc}"><\/script></body></html>`
		: '';
</script>

<section class="section section--dark" id="book">
	<div class="container booking">
		<div class="booking__text">
			<p class="eyebrow eyebrow--light">{d.eyebrow}</p>
			<h2>{title ?? d.title}</h2>
			<p>{intro ?? d.intro}</p>
			<p class="booking__help">
				{d.help(8)}
				<a href={site.phoneHref}>{site.phone}</a> {d.helpOr} <a href="mailto:{site.email}">{site.email}</a>.
			</p>
			<div class="btn-row">
				{#if booking.bookingUrl && booking.form}
					<!-- Second way to book, next to our own form (Mykyta, Dec 25 2026). -->
					<a class="btn btn--light" href={booking.bookingUrl} target="_blank" rel="noopener">{d.bookOnSquare}</a>
				{:else if booking.bookingUrl && (booking.serviceUrl || widgetDoc)}
					<a class="btn btn--light" href={booking.bookingUrl} target="_blank" rel="noopener">{d.openBookingPage}</a>
				{/if}
				{#if booking.giftCardUrl}
					<a class="btn btn--ghost-light" href={booking.giftCardUrl}>Buy a gift card</a>
				{/if}
			</div>
			{#if booking.bookingUrl && booking.form}
				<p class="booking__alt">{d.alt}</p>
			{/if}
		</div>
		<div class="booking__widget">
			{#if booking.form}
				<BookingForm />
			{:else if booking.serviceUrl}
				<iframe
					class="booking__frame"
					src={booking.serviceUrl}
					title={d.frameTitle}
					width="100%"
				></iframe>
			{:else if widgetDoc}
				<iframe
					srcdoc={widgetDoc}
					title={d.frameTitle}
					width="100%"
					height="820"
					sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation-by-user-activation"
				></iframe>
			{:else if booking.bookingUrl}
				<div class="booking__card">
					<p class="booking__card-title">{d.cardTitle}</p>
					<ol class="booking__steps">
						{#each d.steps as step}<li>{step}</li>{/each}
					</ol>
					<a class="btn booking__cta" href={booking.bookingUrl} target="_blank" rel="noopener">{d.cardButton}</a>
					<p class="booking__note">{d.cardNote}</p>
				</div>
			{:else}
				<div class="booking__ph">
					<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="10" width="36" height="32" rx="3" /><path d="M6 19h36M16 6v8M32 6v8M14 27h4M22 27h4M30 27h4M14 34h4M22 34h4" /></svg>
					<p class="booking__ph-title">Square Appointments booking</p>
					<p>
						The live booking calendar loads here. Paste the widget script URL into
						<code>booking.widgetScriptSrc</code> in <code>src/lib/site.svelte.ts</code>.
					</p>
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.booking { display: grid; gap: 48px; grid-template-columns: 1fr 1.3fr; align-items: start; }
	.booking h2 { color: var(--cream); }
	.booking__text p { color: rgba(247, 243, 234, 0.82); }
	.booking__help a { color: var(--cream); }
	.booking__alt { font-size: 0.9rem; margin-top: 12px; }
	.booking__widget iframe { border: 0; border-radius: var(--radius); background: #fff; }
	/* Square's page can't tell us its height (cross-origin, no resize messages), so the
	   frame is sized to fit the longest step: the service page with all lengths and
	   add-ons (~1320px of content at desktop width, ~1370px on phones). */
	.booking__frame { display: block; height: 1400px; }
	@media (max-width: 600px) { .booking__frame { height: 1460px; } }
	.booking__card { background: var(--cream); color: var(--green); border-radius: var(--radius); padding: 40px; }
	.booking__card-title { font-family: var(--font-head); font-size: 2rem; margin: 0 0 16px; color: var(--green); }
	.booking__steps { margin: 0 0 28px; padding-left: 1.3em; display: grid; gap: 10px; color: var(--green); }
	.booking__steps li { color: var(--green); }
	.booking__cta { width: 100%; text-align: center; }
	.booking__note { font-size: 0.85rem; margin: 14px 0 0; color: var(--green-soft); }
	@media (max-width: 600px) { .booking__card { padding: 28px 22px; } }
	.booking__ph {
		border: 1.5px dashed rgba(247, 243, 234, 0.45); border-radius: var(--radius);
		min-height: 420px; display: flex; flex-direction: column; align-items: center; justify-content: center;
		text-align: center; padding: 32px; gap: 6px; color: rgba(247, 243, 234, 0.8);
	}
	.booking__ph-title { font-family: var(--font-head); font-size: 1.5rem; color: var(--cream); margin-top: 8px; }
	.booking__ph code { background: rgba(255, 255, 255, 0.1); padding: 1px 6px; border-radius: 3px; font-size: 0.85em; }
	@media (max-width: 860px) { .booking { grid-template-columns: 1fr; } }
</style>
