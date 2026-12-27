<!--
	Our own booking form. Talks to the booking server in worker/ (booking.apiUrl), which
	talks to Square. Steps: length + add-ons + date + time, then contact details, then done.
	Add-ons can't be attached to a Square booking through the API, so the server writes
	them into the booking's note.
	Prepayment: when the server says payment is required, the details step shows Square's
	card field (Web Payments SDK). The card becomes a one-time token here; the server holds
	the total on the card, books, and only then charges it.
-->
<script lang="ts">
	import { booking, site } from '#lib';
	import { t, serverMessage, href, waiverVersion } from '#lib';
	import Waiver from './Waiver.svelte';

	type Variation = { id: string; name: string; minutes: number; priceCents: number };
	type Service = {
		timezone: string;
		includedGuests: number;
		maxExtraGuests: number;
		extraGuestCents: number;
		jacuzziCents: number;
		payment: { mode: 'full' | 'choice' | 'none'; appId?: string; locationId?: string; ready?: boolean };
		variations: Variation[];
	};

	const api = booking.apiUrl;
	// Texts in the page's language. The booking server answers in English: serverMessage()
	// translates its messages. What goes to Square (the booking note) stays in English.
	const T = $derived(t());
	const L = $derived(T.form);
	const say = (msg: string | undefined, fallback: string) => (msg ? serverMessage(msg, T) : fallback);

	let service = $state<Service | null>(null);
	let loadError = $state('');
	let step = $state<'pick' | 'details' | 'done'>('pick');

	let variationId = $state('');
	let extraGuests = $state(0);
	let jacuzzi = $state(true); // on by default; guests can untick it
	let month = $state(''); // YYYY-MM
	let days = $state<Record<string, string[]>>({});
	let daysLoading = $state(false);
	let daysError = $state('');
	let date = $state(''); // YYYY-MM-DD
	let startAt = $state(''); // ISO

	let givenName = $state('');
	let familyName = $state('');
	let phone = $state('');
	let email = $state('');
	let note = $state('');
	let website = $state(''); // honeypot
	let submitting = $state(false);
	let submitError = $state('');
	let receiptUrl = $state('');
	let cardReady = $state(false);
	let cardError = $state('');
	let card: any = null;
	// Digital wallets, shown above the card field when the guest's browser supports them.
	let googlePay: any = null;
	let applePay: any = null;
	let hasGooglePay = $state(false);
	let hasApplePay = $state(false);
	let formEl = $state<HTMLFormElement | null>(null);
	let payLater = $state(false); // "Pay at the sauna", when the guest may choose
	// The waiver is required: "I agree" can only be ticked once the guest has scrolled to the
	// end of it (or opened it on its own page). The server refuses bookings without it.
	let waiverRead = $state(false);
	let waiverAgreed = $state(false);

	const tz = $derived(service?.timezone ?? 'America/New_York');
	const variation = $derived(service?.variations.find((v) => v.id === variationId));
	const totalCents = $derived(
		(variation?.priceCents ?? 0) +
			extraGuests * (service?.extraGuestCents ?? 0) +
			(jacuzzi ? (service?.jacuzziCents ?? 0) : 0),
	);
	// Card payments work only once Square is connected with the payments permission.
	const canPay = $derived(!!service && service.payment.mode !== 'none' && !!service.payment.ready);
	const canChoose = $derived(canPay && service?.payment.mode === 'choice');
	const payNow = $derived(canPay && !(canChoose && payLater));
	const payWhen = $derived(canChoose && step === 'pick' ? L.payWhenPick : payNow ? L.payWhenNow : L.toPayAtSauna);
	const today = $derived(localDate(new Date(), tz));
	const thisMonth = $derived(today.slice(0, 7));

	$effect(() => {
		fetch(`${api}/api/service`)
			.then(async (r) => {
				const d = await r.json();
				if (!r.ok) throw new Error(say(d.error, L.unavailable));
				if (d.payment?.mode === 'full' && !d.payment.ready) throw new Error(L.updating);
				service = d;
				variationId = d.variations[0]?.id ?? '';
				month = localDate(new Date(), d.timezone).slice(0, 7);
			})
			.catch((e) => (loadError = e?.message || L.unavailable));
	});

	// Load free times whenever the length or month changes.
	$effect(() => {
		if (!variationId || !month) return;
		const ctrl = new AbortController();
		daysLoading = true;
		daysError = '';
		fetch(`${api}/api/availability?variation=${encodeURIComponent(variationId)}&month=${month}`, { signal: ctrl.signal })
			.then(async (r) => {
				const d = await r.json();
				if (!r.ok) throw new Error(say(d.error, L.daysError));
				days = d.days;
				daysLoading = false;
				if (date && !days[date]) date = '';
				if (startAt && !(days[date] ?? []).includes(startAt)) startAt = '';
			})
			.catch((e) => {
				if (e?.name === 'AbortError') return;
				daysError = e?.message || L.daysError;
				daysLoading = false;
			});
		return () => ctrl.abort();
	});

	function localDate(d: Date, timeZone: string) {
		return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
	}
	// Dropdown: "1–8 guests (included)", then "8+1 guests (+$50)", "8+2 guests (+$100)"...
	// (Mykyta, Dec 25 2026). The base price covers includedGuests people.
	const included = () => service?.includedGuests ?? 8;
	const guestsLabel = (extra: number) => L.guestsLabel(included(), extra);
	const money = (c: number) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;
	const hours = (m: number) => L.hours(m);
	const cap = (s: string) => s.charAt(0).toLocaleUpperCase(T.locale) + s.slice(1);
	// Square's service names are English: other languages name the session themselves.
	const serviceName = (v?: Variation) => (v ? L.serviceName(hours(v.minutes)) || v.name : '');
	const timeLabel = (iso: string) =>
		new Intl.DateTimeFormat(T.locale, { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
	const dateLabel = (iso: string) =>
		cap(new Intl.DateTimeFormat(T.locale, { timeZone: tz, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(iso)));
	// Week starts on Sunday, as in the US. 2026-01-04 was a Sunday.
	const weekdays = $derived(
		Array.from({ length: 7 }, (_, i) =>
			cap(new Intl.DateTimeFormat(T.locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + i)))).slice(0, 2),
		),
	);

	// Calendar grid for `month` (plain calendar math, no time zone needed).
	const grid = $derived.by(() => {
		if (!month) return [];
		const [y, m] = month.split('-').map(Number);
		const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
		const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
		const cells: (string | null)[] = Array(first).fill(null);
		for (let d = 1; d <= count; d++) cells.push(`${month}-${String(d).padStart(2, '0')}`);
		return cells;
	});
	const monthLabel = $derived.by(() => {
		if (!month) return '';
		const [y, m] = month.split('-').map(Number);
		return cap(new Intl.DateTimeFormat(T.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1))));
	});
	function shiftMonth(n: number) {
		const [y, m] = month.split('-').map(Number);
		const d = new Date(Date.UTC(y, m - 1 + n, 1));
		month = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
		date = '';
		startAt = '';
	}

	// Square's Web Payments SDK, loaded only when prepayment is on.
	const SQUARE_JS = 'https://web.squarecdn.com/v1/square.js';
	let sdk: Promise<any> | null = null;
	function loadSquare(): Promise<any> {
		return (sdk ??= new Promise((resolve, reject) => {
			if ((window as any).Square) return resolve((window as any).Square);
			const s = document.createElement('script');
			s.src = SQUARE_JS;
			s.onload = () => resolve((window as any).Square);
			s.onerror = () => { sdk = null; reject(new Error(L.cardLoadError)); };
			document.head.append(s);
		}));
	}

	/**
	 * Mounts Square's payment methods into the element: Apple Pay and Google Pay buttons when
	 * the browser offers them, then the card field. Removed again when the step changes.
	 * Apple Pay only shows in Safari on an Apple device, and only once graftonsauna.com is
	 * registered for Apple Pay in the Square Developer Console.
	 */
	function squarePay(node: HTMLElement) {
		let gone = false;
		cardReady = false;
		cardError = '';
		(async () => {
			const Square = await loadSquare();
			const payments = Square.payments(service!.payment.appId, service!.payment.locationId);
			// The total can't change on this step: the guest goes back to the calendar to change it.
			const request = () =>
				payments.paymentRequest({
					countryCode: 'US',
					currencyCode: 'USD',
					total: { amount: (totalCents / 100).toFixed(2), label: site.name },
				});
			// Wallets are optional: if one isn't available, the others still load.
			try {
				const gp = await payments.googlePay(request());
				if (gone) gp.destroy();
				else {
					await gp.attach(node.querySelector('.bf__gpay'), { buttonColor: 'black', buttonSizeMode: 'fill', buttonType: 'pay' });
					googlePay = gp;
					hasGooglePay = true;
				}
			} catch (e) {
				console.info('Google Pay not available', e);
			}
			try {
				const ap = await payments.applePay(request());
				if (gone) ap.destroy?.();
				else {
					applePay = ap;
					hasApplePay = true;
				}
			} catch (e) {
				console.info('Apple Pay not available', e);
			}
			const c = await payments.card({
				style: {
					input: { color: '#1f2a24', fontSize: '16px' },
					'.input-container': { borderColor: '#d9d2c3', borderRadius: '6px' },
					'.input-container.is-focus': { borderColor: '#1f3a2c' },
					'.message-text': { color: '#6b6b6b' },
				},
			});
			if (gone) return c.destroy();
			await c.attach(node.querySelector('.bf__card'));
			card = c;
			cardReady = true;
		})().catch((e) => (cardError = say(e?.message, L.cardLoadError)));
		return {
			destroy() {
				gone = true;
				card?.destroy();
				googlePay?.destroy();
				applePay?.destroy?.();
				card = googlePay = applePay = null;
				cardReady = hasGooglePay = hasApplePay = false;
			},
		};
	}

	/** Marks the waiver as read once its box is scrolled to the end (or needs no scrolling). */
	function waiverBox(node: HTMLElement) {
		const check = () => {
			if (node.scrollTop + node.clientHeight >= node.scrollHeight - 24) waiverRead = true;
		};
		check();
		node.addEventListener('scroll', check, { passive: true });
		return { destroy: () => node.removeEventListener('scroll', check) };
	}

	/** The checkbox is disabled until read, so the browser's own "required" check skips it. */
	function waiverOk() {
		if (waiverRead && waiverAgreed) return true;
		submitError = L.waiverMissing;
		document.querySelector('.bf__waiver')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
		return false;
	}

	/** Card -> one-time token. Square may show the bank's check (3-D Secure) here. */
	async function cardToken(): Promise<string | null> {
		if (!card) throw new Error(L.cardStillLoading);
		const result = await card.tokenize({
			amount: (totalCents / 100).toFixed(2),
			currencyCode: 'USD',
			intent: 'CHARGE',
			customerInitiated: true,
			sellerKeyedIn: false,
			billingContact: { givenName, familyName, email: email || undefined, phone },
		});
		if (result.status === 'OK') return result.token;
		submitError = say(result.errors?.[0]?.message, L.checkCard);
		return null;
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitError = '';
		if (!waiverOk()) return;
		submitting = true;
		let sourceId: string | undefined;
		if (payNow) {
			const token = await cardToken().catch((err) => ((submitError = say(err?.message, L.checkCard)), null));
			if (!token) return void (submitting = false);
			sourceId = token;
		}
		await book(sourceId);
	}

	/**
	 * Apple Pay / Google Pay button. Apple requires tokenize() to start straight from the
	 * click, with nothing awaited before it, so the name and phone are checked synchronously.
	 */
	function walletPay(method: any) {
		submitError = '';
		if (!method || submitting || !formEl?.reportValidity() || !waiverOk()) return;
		submitting = true;
		const pending = method.tokenize();
		pending
			.then((result: any) => {
				if (result.status === 'OK') return book(result.token);
				// The guest closed the wallet sheet: not an error worth shouting about.
				if (result.status !== 'Cancel') submitError = say(result.errors?.[0]?.message, L.walletFailed);
				submitting = false;
			})
			.catch((err: any) => {
				submitError = say(err?.message, L.walletFailed);
				submitting = false;
			});
	}

	async function book(sourceId?: string) {
		submitting = true;
		try {
			const r = await fetch(`${api}/api/book`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ variationId, startAt, extraGuests, jacuzzi, givenName, familyName, phone, email, note, website, sourceId, payAtVisit: !payNow, waiverAccepted: waiverAgreed, waiverVersion }),
			});
			const d = await r.json();
			if (!r.ok) {
				submitError = say(d.error, L.bookingFailed);
				if (r.status === 409) {
					// The time was taken: go back to the calendar and refresh it.
					step = 'pick';
					startAt = '';
					const m = month;
					month = '';
					queueMicrotask(() => (month = m));
				}
				return;
			}
			receiptUrl = d.receiptUrl ?? '';
			step = 'done';
		} catch {
			submitError = L.unreachable;
		} finally {
			submitting = false;
		}
	}

	function reset() {
		step = 'pick';
		startAt = '';
		date = '';
		note = '';
		payLater = false;
		waiverRead = waiverAgreed = false;
		const m = month;
		month = '';
		queueMicrotask(() => (month = m));
	}
</script>

<div class="bf">
	{#if loadError}
		<p class="bf__title">{L.title}</p>
		<p>{loadError}</p>
		<p>
			{L.callUs} <a href={site.phoneHref}>{site.phone}</a>{#if booking.bookingUrl}{L.orSquare}
				<a href={booking.bookingUrl} target="_blank" rel="noopener">{L.squarePage}</a>{/if}.
		</p>
	{:else if !service}
		<p class="bf__loading">{L.loading}</p>
	{:else if step === 'done'}
		<div class="bf__done" role="status">
			<p class="bf__title">{L.booked}</p>
			<p class="bf__when">{dateLabel(startAt)} {L.at} {timeLabel(startAt)}</p>
			<p>{serviceName(variation)}, {guestsLabel(extraGuests)}{jacuzzi ? `, ${L.hotJacuzzi}` : ''}.</p>
			{#if payNow}
				<div class="bf__paid">
					<p class="bf__paid-head">✓ {L.paidHead} <strong>{money(totalCents)}</strong> {L.byCard}</p>
					<p>{L.paidText}</p>
					{#if receiptUrl}
						<a class="btn" href={receiptUrl} target="_blank" rel="noopener">{L.receipt}</a>
						<p class="bf__fine">{L.receiptNote}</p>
					{/if}
				</div>
			{:else}
				<p>{L.total} <strong>{money(totalCents)}</strong>, {L.toPayAtSauna}.</p>
			{/if}
			<p>{L.confirmation(!!email)} <a href={site.phoneHref}>{site.phone}</a>.</p>
			<button type="button" class="btn btn--ghost" onclick={reset}>{L.another}</button>
		</div>
	{:else if step === 'pick'}
		<fieldset class="bf__group">
			<legend>{L.howLong}</legend>
			<div class="bf__chips">
				{#each service.variations as v}
					<button type="button" class="bf__chip" aria-pressed={variationId === v.id} onclick={() => { variationId = v.id; startAt = ''; }}>
						<span>{hours(v.minutes)}</span><small>{money(v.priceCents)}</small>
					</button>
				{/each}
			</div>
		</fieldset>

		<div class="bf__row">
			<label class="bf__field">
				<span>{L.guests}</span>
				<select bind:value={extraGuests}>
					{#each Array(service.maxExtraGuests + 1) as _, i}
						<option value={i}>
							{guestsLabel(i)}{i ? ` (+${money(i * service.extraGuestCents)})` : ` (${L.included})`}
						</option>
					{/each}
				</select>
			</label>
			<label class="bf__check">
				<input type="checkbox" bind:checked={jacuzzi} />
				<span>{L.hotJacuzziCheck} <small>+{money(service.jacuzziCents)}</small></span>
			</label>
		</div>

		<div class="bf__cal">
			<div class="bf__cal-head">
				<button type="button" class="bf__nav" aria-label={L.prevMonth} disabled={month <= thisMonth} onclick={() => shiftMonth(-1)}>‹</button>
				<span>{monthLabel}</span>
				<button type="button" class="bf__nav" aria-label={L.nextMonth} onclick={() => shiftMonth(1)}>›</button>
			</div>
			<div class="bf__grid" class:bf__grid--loading={daysLoading}>
				{#each weekdays as wd}<span class="bf__dow">{wd}</span>{/each}
				{#each grid as d}
					{#if d}
						<button
							type="button"
							class="bf__day"
							aria-pressed={date === d}
							disabled={!days[d]?.length}
							onclick={() => { date = d; startAt = ''; }}
						>{Number(d.slice(8))}</button>
					{:else}
						<span></span>
					{/if}
				{/each}
			</div>
			{#if daysError}
				<p class="bf__error">{daysError}</p>
			{:else if !daysLoading && !Object.keys(days).length}
				<p class="bf__hint">{L.noTimes} <button type="button" class="bf__link" onclick={() => shiftMonth(1)}>{L.nextMonthLink}</button></p>
			{/if}
		</div>

		{#if date && days[date]}
			<fieldset class="bf__group">
				<legend>{L.startTime}, {dateLabel(days[date][0])}</legend>
				<div class="bf__chips bf__chips--times">
					{#each days[date] as t}
						<button type="button" class="bf__chip" aria-pressed={startAt === t} onclick={() => (startAt = t)}>{timeLabel(t)}</button>
					{/each}
				</div>
			</fieldset>
		{/if}

		{#if submitError}<p class="bf__error" role="alert">{submitError}</p>{/if}
		<div class="bf__foot">
			<p class="bf__total">{L.total} <strong>{money(totalCents)}</strong> <small>{payWhen}</small></p>
			<button type="button" class="btn" disabled={!startAt} onclick={() => { submitError = ''; step = 'details'; }}>{L.continue}</button>
		</div>
	{:else}
		<form class="bf__details" onsubmit={submit} bind:this={formEl}>
			<button type="button" class="bf__link bf__back" onclick={() => (step = 'pick')}>{L.changeTime}</button>
			<p class="bf__summary">
				<strong>{dateLabel(startAt)}, {timeLabel(startAt)}</strong><br />
				{serviceName(variation)}, {guestsLabel(extraGuests)}{jacuzzi ? `, ${L.hotJacuzzi}` : ''}
			</p>
			<div class="bf__row">
				<label class="bf__field"><span>{L.firstName}</span><input required autocomplete="given-name" bind:value={givenName} /></label>
				<label class="bf__field"><span>{L.lastName}</span><input autocomplete="family-name" bind:value={familyName} /></label>
			</div>
			<div class="bf__row">
				<label class="bf__field"><span>{L.phone}</span><input required type="tel" autocomplete="tel" bind:value={phone} /></label>
				<label class="bf__field"><span>{L.email} <small>{L.optional}</small></span><input type="email" autocomplete="email" bind:value={email} /></label>
			</div>
			<label class="bf__field"><span>{L.anything} <small>{L.optional}</small></span><textarea rows="2" maxlength="500" bind:value={note}></textarea></label>
			<div class="bf__field bf__waiver">
				<span>{L.waiver} <small>{L.waiverRequired}</small></span>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable text must be reachable by keyboard) -->
				<div class="bf__waiver-text" tabindex="0" role="region" aria-label={T.waiver.title} use:waiverBox>
					<Waiver />
				</div>
				<p class="bf__waiver-links">
					{#if !waiverRead}{L.waiverScroll}{/if}
					<a href={href('/waiver')} target="_blank" rel="noopener" onclick={() => (waiverRead = true)}>{T.waiver.openPage}</a>
				</p>
				<label class="bf__check" class:bf__check--off={!waiverRead}>
					<input type="checkbox" required disabled={!waiverRead} bind:checked={waiverAgreed} onchange={() => { if (submitError === L.waiverMissing) submitError = ''; }} />
					<span>{L.waiverAgree}</span>
				</label>
			</div>
			{#if canChoose}
				<fieldset class="bf__group bf__payopts">
					<legend>{L.payment}</legend>
					<label class="bf__check"><input type="radio" name="pay" value={false} bind:group={payLater} /><span>{L.payNowOnline}</span></label>
					<label class="bf__check"><input type="radio" name="pay" value={true} bind:group={payLater} /><span>{L.payAtSauna}</span></label>
				</fieldset>
			{/if}
			{#if payNow}
				<div class="bf__field bf__pay" use:squarePay>
					<span>{L.pay(money(totalCents))} <small>{L.chargedNote}</small></span>
					<div class="bf__wallets" class:bf__wallets--on={hasApplePay || hasGooglePay}>
						<button
							type="button"
							class="bf__apay"
							hidden={!hasApplePay}
							aria-label={L.applePay}
							disabled={submitting}
							onclick={() => walletPay(applePay)}
						></button>
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Google's own button inside handles keys) -->
						<div class="bf__gpay" hidden={!hasGooglePay} onclick={() => walletPay(googlePay)}></div>
					</div>
					{#if hasApplePay || hasGooglePay}<p class="bf__or"><span>{L.orCard}</span></p>{/if}
					<div class="bf__card"></div>
					{#if cardError}<p class="bf__error">{cardError}</p>{/if}
				</div>
			{/if}
			<label class="bf__hp" aria-hidden="true">{L.honeypot} <input tabindex="-1" autocomplete="off" bind:value={website} /></label>
			{#if submitError}<p class="bf__error" role="alert">{submitError}</p>{/if}
			<div class="bf__foot">
				<p class="bf__total">{L.total} <strong>{money(totalCents)}</strong> <small>{payWhen}</small></p>
				<button class="btn" disabled={submitting || (payNow && !cardReady)}>
					{submitting ? (payNow ? L.paying : L.booking) : payNow ? L.payAndBook(money(totalCents)) : T.book}
				</button>
			</div>
			<p class="bf__fine">{L.cancelNote(site.phone)}</p>
		</form>
	{/if}
</div>

<style>
	.bf { background: var(--cream); color: var(--ink); border-radius: var(--radius); padding: 32px; }
	.bf :global(p) { color: var(--ink); }
	.bf a { color: var(--green); }
	.bf__title { font-family: var(--font-head); font-size: 2rem; color: var(--green) !important; margin: 0 0 8px; line-height: 1.1; }
	.bf__loading { min-height: 300px; display: grid; place-items: center; color: var(--muted) !important; }
	.bf__group { border: 0; padding: 0; margin: 0 0 18px; }
	.bf__group legend, .bf__field > span, .bf__cal-head span {
		font-size: 0.78rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--green); margin-bottom: 8px; padding: 0;
	}
	.bf__chips { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; }
	.bf__chips--times { grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); }
	.bf__chip {
		font: inherit; font-size: 0.95rem; cursor: pointer; padding: 8px 6px; border-radius: var(--radius);
		border: 1px solid var(--line); background: #fff; color: var(--green); display: grid; line-height: 1.25;
	}
	.bf__chip small { color: var(--muted); font-size: 0.8rem; }
	.bf__chip:hover { border-color: var(--green); }
	.bf__chip[aria-pressed='true'] { background: var(--green); border-color: var(--green); color: var(--cream); }
	.bf__chip[aria-pressed='true'] small { color: rgba(247, 243, 234, 0.8); }
	.bf__row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; align-items: end; }
	.bf__field { display: grid; margin-bottom: 0; }
	.bf__field small { text-transform: none; letter-spacing: 0; color: var(--muted); }
	.bf__field select, .bf__field input, .bf__field textarea {
		font: inherit; font-size: 1rem; padding: 9px 10px; border: 1px solid var(--line); border-radius: var(--radius); background: #fff; color: var(--ink); width: 100%;
	}
	.bf__field textarea { resize: vertical; }
	.bf__details > .bf__field { margin-bottom: 14px; }
	.bf__check { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--radius); background: #fff; cursor: pointer; color: var(--green); }
	.bf__check input { width: 18px; height: 18px; accent-color: var(--green); }
	.bf__check small { color: var(--muted); }
	.bf__cal { margin-bottom: 16px; }
	.bf__cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
	.bf__cal-head span { margin: 0; }
	.bf__nav { font: inherit; font-size: 1.4rem; line-height: 1; width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--line); background: #fff; color: var(--green); cursor: pointer; }
	.bf__nav:disabled { opacity: 0.35; cursor: default; }
	.bf__grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; transition: opacity 0.2s; }
	.bf__grid--loading { opacity: 0.45; pointer-events: none; }
	.bf__dow { text-align: center; font-size: 0.75rem; color: var(--muted); }
	.bf__day { font: inherit; font-size: 0.95rem; height: 40px; border: 1px solid transparent; border-radius: var(--radius); background: #fff; color: var(--green); cursor: pointer; }
	.bf__day:hover:not(:disabled) { border-color: var(--green); }
	.bf__day:disabled { background: transparent; color: #b5b0a5; cursor: default; }
	.bf__day[aria-pressed='true'] { background: var(--green); color: var(--cream); }
	.bf__hint { font-size: 0.9rem; margin: 8px 0 0; color: var(--muted) !important; }
	.bf__link { font: inherit; background: none; border: 0; padding: 0; color: var(--green); text-decoration: underline; cursor: pointer; }
	.bf__back { margin-bottom: 12px; text-decoration: none; }
	.bf__foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-top: 1px solid var(--line); padding-top: 16px; }
	.bf__total { margin: 0; color: var(--green) !important; font-size: 1.1rem; }
	.bf__total small { color: var(--muted); font-size: 0.85rem; }
	.bf__foot .btn:disabled { opacity: 0.45; cursor: default; }
	.bf__error { color: #9b2c1f !important; font-size: 0.95rem; }
	.bf__summary { background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: 12px 14px; color: var(--green) !important; }
	.bf__pay { margin-bottom: 14px; }
	.bf__waiver { margin-bottom: 14px; }
	.bf__waiver-text {
		max-height: 220px; overflow-y: auto; background: #fff; border: 1px solid var(--line); border-radius: var(--radius);
		padding: 12px 14px; font-size: 0.9rem; line-height: 1.5; margin-bottom: 6px; text-transform: none; letter-spacing: 0;
	}
	.bf__waiver-text:focus-visible { outline: 2px solid var(--green); outline-offset: 2px; }
	.bf__waiver-links { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 12px; font-size: 0.85rem; color: var(--muted) !important; margin: 0 0 8px; }
	.bf__check--off { opacity: 0.55; cursor: not-allowed; }
	.bf__payopts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
	.bf__payopts legend { grid-column: 1 / -1; }
	@media (max-width: 600px) { .bf__payopts { grid-template-columns: 1fr; } }
	.bf__card { min-height: 90px; }
	.bf__wallets { display: none; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); margin-bottom: 4px; }
	.bf__wallets--on { display: grid; }
	.bf__wallets [hidden] { display: none; }
	/* Both wallet buttons: same height and corners. Google's button (inside .bf__gpay) is
	   stretched to fill its box and clipped to the same radius as Apple's. */
	.bf__wallets { --wallet-h: 48px; --wallet-r: 6px; align-items: stretch; }
	.bf__gpay { height: var(--wallet-h); border-radius: var(--wallet-r); overflow: hidden; background: #000; }
	.bf__gpay :global(*) { box-sizing: border-box; }
	.bf__gpay :global(> div), .bf__gpay :global(button), .bf__gpay :global(iframe) { width: 100% !important; height: 100% !important; min-height: 0 !important; border-radius: var(--wallet-r) !important; }
	.bf__apay {
		-webkit-appearance: -apple-pay-button; -apple-pay-button-type: pay; -apple-pay-button-style: black;
		display: block; width: 100%; height: var(--wallet-h); padding: 0; border: 0; border-radius: var(--wallet-r); cursor: pointer; background: #000;
	}
	.bf__or { display: flex; align-items: center; gap: 10px; font-size: 0.8rem; color: var(--muted) !important; margin: 10px 0; text-transform: none; letter-spacing: 0; }
	.bf__or::before, .bf__or::after { content: ''; flex: 1; border-top: 1px solid var(--line); }
	.bf__fine { font-size: 0.85rem; color: var(--muted) !important; margin: 12px 0 0; }
	.bf__hp { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
	.bf__paid { background: #fff; border: 1px solid var(--green); border-radius: var(--radius); padding: 14px 16px; margin: 0 0 16px; }
	.bf__paid p { margin: 0 0 10px; }
	.bf__paid-head { color: var(--green) !important; font-size: 1.1rem; }
	.bf__paid .bf__fine { margin: 8px 0 0; }
	.bf .bf__paid .btn { color: var(--cream); text-decoration: none; }
	.bf__done .bf__when { font-size: 1.25rem; color: var(--green) !important; }
	@media (max-width: 600px) {
		.bf { padding: 22px 16px; }
		.bf__row { grid-template-columns: 1fr; }
	}
</style>
