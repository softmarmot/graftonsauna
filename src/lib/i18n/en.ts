// English: the site's main language. uk.ts and ru.ts have the same shape (type Dict).
// Prices and guest counts come from Square (pricing, site), so texts that quote them are
// functions of those values.
import type { pricing as Pricing, site as Site } from '../site.svelte';

type P = typeof Pricing;
type S = typeof Site;

const span = (p: P, to: string) => {
	const first = p.lengths[0], last = p.lengths[p.lengths.length - 1];
	return first && last && first.hours !== last.hours ? `${first.hours} ${to} ${last.hours}` : `${first?.hours ?? 2}`;
};

/** "8 guests included; up to 12 with extra guests at $50 each" */
const guestsLine = (p: P) => `${p.includedGuests} guests included; up to ${p.maxGuests} with extra guests at $${p.extraGuest} each`;
const lengthPrices = (p: P, sep: string) => p.lengths.map((l) => `${l.hours} hours $${l.price}`).join(sep);

export const en = {
	/** URL prefix ('' for English), <html lang>, Intl locale, switcher labels. */
	prefix: '',
	htmlLang: 'en',
	locale: 'en-US',
	short: 'EN',
	name: 'English',

	nav: { home: 'Home', about: 'About', services: 'Services', menu: 'Menu', faq: 'FAQ', contact: 'Contact' },
	menuButton: 'Menu',
	languageLabel: 'Language',
	bookNow: 'Book now',
	book: 'Book',
	getDirections: 'Get directions',
	video: 'Video',
	photo: 'Photo',
	tagline: 'Hot sauna, cold water, good company.',

	// Days run Monday (0) to Sunday (6).
	days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
	// Opening hours: the sauna is open around the clock, every day.
	open247: { title: 'Open 24/7', note: 'Every day, including weekends and holidays.' },

	footer: {
		visit: 'Visit',
		directions: 'Get directions →',
		hours: 'Hours',
		contact: 'Contact',
		explore: 'Explore',
		rights: (year: number, name: string) => `© ${year} ${name}. All rights reserved.`,
		payments: 'Payments by Square: Visa · Mastercard · Amex · Apple Pay · Google Pay',
		developedBy: 'Developed by',
	},

	lightbox: { close: 'Close', prev: 'Previous photo', next: 'Next photo', open: (alt: string) => `Open photo: ${alt}`, zoomIn: 'Click to zoom in', zoomOut: 'Click to fit the screen' },
	photos: {
		saunaRoom: 'Our sauna room: two tiers of wooden benches, the heater and a lit salt-brick wall',
		heater: 'Our HUUM electric heater, filled with sauna stones',
		steam: 'Glass door into our sauna, with the stone-filled heater inside',
		woodenBucket: 'Wooden bucket and ladle on the sauna bench, beside the glowing salt-brick wall',
		rusticSauna: 'Our sauna room: L-shaped wooden benches and the HUUM heater',
		hotTub: 'Our hot tub at night, lit blue under string lights',
		hotTubWater: 'Our hot tub at night, lit blue under the string lights',
		hotTubSnow: 'Our hot tub on the deck, lit blue under the string lights',
		lounge: 'Our lounge: brick grill with a wooden mantel and a log-end wall',
		sauna: 'The sauna door, seen from the lounge',
		changing: 'Changing room with hooks and benches',
		shower: 'Shower room with white marble-look tiles',
		loungers: 'Wooden loungers for cooling down between rounds',
		kitchen: 'Kitchen where your food is cooked',
		loungeTv: 'Lounge with the brick grill, log-end wall and TV',
	},

	guestsLine,
	pricingSummary: (p: P) =>
		`Book ${span(p, 'to')} hours. The price covers up to ${p.includedGuests} guests. Bringing more? Each extra guest is $${p.extraGuest}, up to ${p.maxGuests} in total. The hot tub is $${p.jacuzzi} more.`,
	/** Used in English only when Square has no description; otherwise Square's own text shows. */
	serviceDescription: (p: P) =>
		`Private use of the whole room. The price covers up to ${p.includedGuests} people; extra guests are $${p.extraGuest} each, up to ${p.maxGuests} in total. Electric heater, bucket shower, optional hot tub. Bring a swimsuit and towel. The whole booked time is yours: we clean the room after you leave. Please cancel or move your booking at least 24 hours before.`,

	sessions: {
		mostBooked: 'Most booked',
		book: (name: string) => `Book ${name}`,
		hours: (h: number) => `${h} hours`,
		build(p: P) {
			const first = p.lengths[0] ?? { hours: 2, price: 0 };
			const longer = p.lengths.slice(1).map((l) => `${l.hours} h $${l.price}`).join(' · ');
			const payBoth = 'Pay online or at the sauna';
			return [
				{
					name: 'Private Sauna',
					price: first.price,
					unit: `${first.hours} hours`,
					extra: longer,
					guests: `1–${p.includedGuests} guests included`,
					blurb: 'The whole room is yours: a hot electric sauna, an ice-cold bucket shower and a quiet place to rest between rounds.',
					includes: ['Electric sauna, 170–195°F', 'Shock bucket (bucket shower)', 'Water and herbal tea', payBoth],
					featured: false,
				},
				{
					name: 'Sauna & Hot Tub',
					price: first.price + p.jacuzzi,
					unit: `${first.hours} hours`,
					extra: `Hot tub +$${p.jacuzzi} on any length`,
					guests: `1–${p.includedGuests} guests included`,
					blurb: 'Everything in the private session, plus the hot tub heated and waiting for your group.',
					includes: ['Everything in Private Sauna', 'Hot tub, 102°F', 'Ready when you arrive', payBoth],
					featured: true,
				},
				{
					name: 'Bigger Group',
					price: p.extraGuest,
					unit: 'extra guest',
					extra: `Guest ${p.includedGuests + 1} to ${p.maxGuests}, on top of the booking price`,
					guests: `${p.includedGuests + 1}–${p.maxGuests} guests`,
					blurb: `The price covers up to ${p.includedGuests} people. Bringing more friends? Add them when you book.`,
					includes: [`+$${p.extraGuest} for each guest over ${p.includedGuests}`, 'Same price for any length', `Up to ${p.maxGuests} people in total`, payBoth],
					featured: false,
				},
			];
		},
	},

	testimonials: {
		eyebrow: 'Kind words',
		title: 'What our guests say',
		items: [
			{ quote: 'The hot tub after a proper sauna round. We booked again before we left.', name: 'Anna K.' },
			{ quote: 'Spotless, quiet and properly hot. Perfect for a birthday with friends.', name: 'David R.' },
			{ quote: 'The shock bucket made me scream, and the borscht afterwards was the best I’ve had.', name: 'Maria L.' },
		],
	},

	map: { label: 'Map', title: (name: string) => `Map showing ${name}` },

	home: {
		seoTitle: 'Home',
		eyebrow: 'Private sauna for your group',
		title: ['Heat, cold water', 'and time to slow down'],
		lead: (p: P) => `A Finnish-style sauna for your group (${guestsLine(p)}), with an ice-cold shock bucket, an optional hot tub and home-cooked food to order.`,
		bookSession: 'Book a session',
		giftCard: 'Buy a gift card',
		sessionsEyebrow: 'Sessions',
		sessionsTitle: 'Choose how you sauna',
		houseEyebrow: 'The sauna house',
		houseTitle: 'Built for proper heat',
		houseLead: (name: string) => `We built ${name} for the slow kind of sauna: strong, steady heat, cold water close by and nothing on the clock except your own booking.`,
		houseText: 'The room seats eight on two tiers of wooden benches and is warmed by an electric heater, so it is hot and ready the moment you walk in. Step out to the shock bucket, then into the hot tub, and move between heat and cold the way it has been done for centuries.',
		ourStory: 'Our story',
		allServices: 'All services',
		includedEyebrow: 'What’s included',
		includedTitle: 'Everything you need for a proper sauna',
		features: {
			heat: { title: 'Electric sauna heat', text: 'A powerful electric heater with a basket of stones. Steady, even heat from the first minute, with steam whenever you want it.' },
			bucket: { title: 'Shock bucket', text: 'A bucket shower of ice-cold water: pull the rope and it tips over you. The moment everyone talks about afterwards.' },
			jacuzzi: { title: 'Hot tub', text: 'Optional on any booking, heated to 102°F and ready when you arrive.' },
			food: { title: 'Home-cooked food', text: 'Khinkali, borscht, plov and festive platters, cooked to order for your group.' },
		},
		ritualEyebrow: 'The ritual',
		ritualTitle: 'Heat. Cold. Rest. Repeat.',
		ritual: [
			{ t: 'Heat', d: '10–15 minutes in the sauna. Pour water on the stones for steam.' },
			{ t: 'Cold', d: 'Pull the shock bucket or take a cold shower. A few seconds is enough.' },
			{ t: 'Rest', d: 'Sit down with a cup of tea. Let your body settle.' },
			{ t: 'Repeat', d: 'Three rounds is the classic. Go at your own pace.' },
		],
		hoursEyebrow: 'Opening hours',
		hoursTitle: 'When to find us',
		visitTitle: 'Visit us',
		parking: 'Free parking on site.',
	},

	about: {
		seoTitle: 'About',
		seoDescription: (name: string) => `The story behind ${name}.`,
		lead: 'A small sauna house built for slow evenings, good friends and the old ritual of heat and cold.',
		storyEyebrow: 'Our story',
		storyTitle: 'Why we built a sauna',
		story: (name: string) => [
			'We grew up with saunas: in grandparents’ gardens, by lakes, after long winter days. When we could not find one nearby that felt the same, we decided to build it ourselves.',
			`${name} is the result. A hot sauna, an ice-cold shock bucket, a hot tub and good home cooking. Nothing flashy. Just the things that make a sauna worth the drive.`,
			'Every session is private or hosted, so the place always feels calm.',
		],
		traditionEyebrow: 'The tradition',
		traditionTitle: 'Löyly, the breath of the sauna',
		tradition: [
			'In Finland the steam that rises when water hits hot stones has its own word: löyly. It is the heart of every round. Pour a ladle, feel the wave of heat, breathe slowly.',
			'Add a pull of the shock bucket and a cup of herbal tea, and you have a ritual that people have trusted for health, rest and company for more than a thousand years.',
		],
		valuesEyebrow: 'What we care about',
		valuesTitle: 'Our philosophy',
		values: [
			{ t: 'Real heat', d: 'A strong electric heater with a full basket of stones. Hot from the first minute, with as much steam as you like.' },
			{ t: 'Small groups', d: 'One room, eight guests at most. Nobody is rushing you out and nobody is crowding the bench.' },
			{ t: 'Cold done right', d: 'An ice-cold shock bucket and showers, a few steps from the sauna door.' },
			{ t: 'Quiet hosting', d: 'We get everything ready, show you around and then leave you to it.' },
			{ t: 'Clean, always', d: 'A full hour between bookings to clean, restock and bring the heat back up.' },
		],
		hireEyebrow: 'Private hire',
		hireTitle: 'Bring your people',
		hireText: (p: P) =>
			`Birthdays, team days, a weekend with old friends. Book the whole sauna for up to ${p.includedGuests} guests, or up to ${p.maxGuests} with extra guests, add the hot tub and a festive platter, and we will have it all ready when you arrive.`,
		hireButton: 'Ask about private hire',
		gallery: { eyebrow: 'Take a look', title: 'Inside the sauna house' },
	},

	services: {
		seoTitle: 'Services',
		seoDescription: (p: P) => `Private sauna sessions: ${guestsLine(p)}. Optional hot tub.`,
		eyebrow: 'Services & pricing',
		title: 'Sauna sessions',
		lead: 'Every booking is the whole room: the sauna, the shock bucket, water and tea, and the hot tub if you add it.',
		goodToKnow: 'Good to know',
		details: (p: P) => [
			{
				t: 'Private Sauna',
				p: [
					`The whole room for your group: ${guestsLine(p)}. The heater is switched on before you arrive, so the room is fully hot from your first minute.`,
					`${lengthPrices(p, ' · ')}. The price is the same for 1 to ${p.includedGuests} guests.`,
				],
			},
			{
				t: 'Sauna & Hot Tub',
				p: [
					'Everything in the private session, plus our hot tub. Warm water after the cold bucket is the best part of the evening.',
					`Add the hot tub to any booking for $${p.jacuzzi}.`,
				],
			},
		],
		giftEyebrow: 'Gift cards',
		giftTitle: 'Give someone a sauna',
		giftLead: 'Square eGift cards in any amount, delivered by email.',
		giftButton: 'Buy a gift card',
	},

	menu: {
		seoTitle: 'Menu',
		seoDescription: 'Home-cooked khinkali, khachapuri, borscht, plov and festive meat platters, made to order.',
		eyebrow: 'Home cooking',
		title: 'Homemade treats',
		lead: 'Made with love and care. Every dish is cooked to order for you and your group, so order ahead and it will be ready when you come out of the sauna.',
		dishesEyebrow: 'Signature dishes',
		dishesTitle: 'From our kitchen',
		dishes: [
			{ name: 'Khinkali', tagline: 'Juicy and aromatic', desc: 'Georgian dumplings filled with spiced meat and a rich broth inside.', img: 'images/menu/khinkali.jpg' },
			{ name: 'Khachapuri', tagline: 'Cheesy delight', desc: 'Boat-shaped bread baked with melted cheese, finished with an egg yolk and butter.', img: 'images/menu/khachapuri.jpg' },
			{ name: 'Chebureki', tagline: 'Crisp and tasty', desc: 'Golden fried turnovers with a juicy minced meat filling.', img: 'images/menu/chebureki.jpg' },
			{ name: 'Ukrainian borscht', tagline: 'With pampushky', desc: 'Beetroot soup with sour cream and dill, served with soft garlic buns.', img: 'images/menu/borscht.jpg' },
			{ name: 'Plov', tagline: 'Fragrant and fluffy', desc: 'Rice slow-cooked with tender meat, carrots, whole garlic and spices.', img: 'images/menu/plov.jpg' },
			{ name: 'Home-style zharkoe', tagline: 'Hearty and aromatic', desc: 'Braised meat with potatoes and vegetables, the way it’s made at home.', img: 'images/menu/zharkoe.jpg' },
		],
		plattersEyebrow: 'For celebrations',
		plattersTitle: 'Festive meat platters',
		plattersLead: 'Five generous platters for the table, from a classic mix to a full festive spread. Ask us what goes on each one.',
		platters: [
			{ name: 'Platter No. 1', tagline: 'Classic mix', img: 'images/menu/platter-1.jpg' },
			{ name: 'Platter No. 2', tagline: 'Hearty and tasty', img: 'images/menu/platter-2.jpg' },
			{ name: 'Platter No. 3', tagline: 'Premium choice', img: 'images/menu/platter-3.jpg' },
			{ name: 'Platter No. 4', tagline: 'For the whole group', img: 'images/menu/platter-4.jpg' },
			{ name: 'Platter No. 5', tagline: 'Festive flavour', img: 'images/menu/platter-5.jpg' },
		],
		orderEyebrow: 'How to order',
		orderTitle: 'Cooked to order, for you and your family',
		orderLead: 'Call us at least a day before your visit and tell us what you’d like. We can serve it at the sauna or pack it to take home.',
		call: (phone: string) => `Call ${phone}`,
		emailOrder: 'Email your order',
		emailSubject: 'Food order',
		promises: ['Only fresh ingredients', 'Cooked with heart', 'Quality you can rely on'],
		note: 'Tasty · Quality · Homemade. Prices on request, and the menu may change with the season. Please tell us about any allergies.',
	},

	faq: {
		seoTitle: 'FAQ',
		seoDescription: 'Answers to common questions about visiting the sauna.',
		eyebrow: 'Good to know',
		title: 'Frequently asked questions',
		leadBefore: 'Can’t find your answer? Call',
		leadOr: 'or email',
		items: (p: P, s: S) => [
			{ q: 'What should I bring?', a: 'A swimsuit and a towel, plus water shoes or flip-flops. Water and tea are on us.' },
			{ q: 'Is the sauna private?', a: `Yes. Every booking is the whole room, just for your group: ${guestsLine(p)}.` },
			{ q: 'How hot is the sauna?', a: 'Usually between 170°F and 195°F. The electric heater has a basket of stones, so you can pour water for steam and make each round as gentle or as strong as you like.' },
			{ q: 'What is a shock bucket?', a: 'A bucket of ice-cold water above your head that you tip over yourself with a pull of the rope. It is the fastest way to cool down between sauna rounds.' },
			{ q: 'How long can I book?', a: `${lengthPrices(p, ', ')}. The whole booked time is yours: we clean the room after you leave. The price covers up to ${p.includedGuests} guests; each extra guest is $${p.extraGuest}, up to ${p.maxGuests} in total. The hot tub is $${p.jacuzzi} more. You can pay by card when you book or pay at the sauna.` },
			{ q: 'Can we order food?', a: 'Yes. Our home-cooked dishes and festive platters are made to order. Call us at least a day ahead and they will be ready when you arrive.' },
			{ q: 'Is swimwear required?', a: 'It is up to your group: every booking is private.' },
			{ q: 'Can I come if I am pregnant or have a health condition?', a: 'Please check with your doctor before booking. Heat and cold exposure are not suitable for everyone.' },
			{ q: 'What is your cancellation policy?', a: `Please cancel or move your booking at least 24 hours before your visit: call ${s.phone}. You can pay by card when you book or pay at the sauna.` },
			{ q: 'Is there parking?', a: 'Yes, free parking is on site, right next to the sauna.' },
			{ q: 'Can children come?', a: 'Children aged 12 and over are welcome with an adult.' },
		],
	},

	contact: {
		seoTitle: 'Contact',
		seoDescription: (name: string) => `How to find and contact ${name}.`,
		eyebrow: 'Get in touch',
		title: 'Contact & directions',
		lead: 'Questions about a booking, food or a private event? We usually reply within a day.',
		call: 'Call',
		callNote: 'Any day of the week',
		email: 'Email',
		emailNote: 'Bookings, food orders and anything else',
		visit: 'Visit',
		freeParking: 'free parking',
		hours: 'Opening hours',
		finding: 'Finding us',
		note: 'Arrive 10 minutes early so we can show you around. Your session time starts at the booked time.',
	},

	error: {
		notFoundTitle: 'Page not found',
		otherTitle: 'Something went wrong',
		notFoundHeading: 'This page has cooled off',
		lead: 'The page you are looking for isn’t here. Head back to the start and warm up again.',
		home: 'Back to home',
	},

	slot: {
		eyebrow: 'Reservations',
		title: 'Book your session',
		intro: 'Pick a date, a time and how long you want the room. Square sends a confirmation by email and a reminder by text before you arrive.',
		help: (n: number) => `Booking for a group bigger than ${n} or a private event? Call`,
		helpOr: 'or email',
		bookOnSquare: 'Book on Square',
		openBookingPage: 'Open booking page',
		alt: 'Prefer Square? "Book on Square" opens Square\'s own booking page in a new tab. The full price is paid by card there when you book.',
		frameTitle: 'Book a session',
		cardTitle: 'Reserve the room',
		steps: ['Pick how long you want the room', 'Add extra guests or the hot tub', 'Choose a free date and time', "Leave your name and phone, and you're booked"],
		cardButton: 'Book a session',
		cardNote: 'Opens our booking page, powered by Square, in a new tab. Paid in full when you book.',
	},

	/**
	 * Waiver and release of liability. Shown inside the booking form (the guest must scroll to
	 * the end and tick "I agree") and on its own page, /waiver. The English text is the one that
	 * counts: the other languages are translations. When the wording changes, change
	 * waiverVersion in src/lib/waiver.ts too, so each booking records which text was agreed.
	 */
	waiver: {
		seoTitle: 'Waiver',
		seoDescription: 'The waiver and release of liability every guest agrees to when booking the sauna.',
		eyebrow: 'Before you book',
		title: 'Waiver and release of liability',
		updated: (date: string) => `Version of ${date}`,
		englishCounts: '',
		intro: (name: string) =>
			`Please read this carefully. By booking a session at ${name} ("the sauna", "we", "us") you agree to it for yourself and for every guest in your group. It limits your right to make a claim against us.`,
		sections: (name: string) => [
			{
				h: '1. Who this covers',
				p: [
					'I am at least 18 years old. I am booking for myself and for the guests in my group, and I will show this waiver to each of them before the session. Each guest who uses the sauna agrees to it too.',
					'Guests under 18 may only come with a parent or legal guardian, who agrees to this waiver for them and watches them at all times.',
				],
			},
			{
				h: '2. Health risks',
				p: [
					'I understand that high heat, steam, cold water from the shock bucket and the hot tub put strain on the body. They can cause dizziness, fainting, dehydration, heat exhaustion, burns, a sudden change in blood pressure or heart rhythm, and in rare cases serious injury or death. Wet floors and steps can be slippery.',
					'No one should use the sauna or the hot tub without first asking a doctor if they are pregnant, have heart disease, high or low blood pressure, epilepsy, diabetes, a recent illness or surgery, or take medicine that affects how the body handles heat. I confirm that every guest in my group is fit to use them, or has a doctor’s OK.',
				],
			},
			{
				h: '3. Safe use',
				p: [
					'We will not use the sauna or the hot tub under the influence of alcohol or drugs. We will drink water, keep each round in the heat short, cool down slowly, and leave the heat at once if anyone feels unwell.',
					'We will not touch the heater or put anything on it, and will follow the posted rules and any instructions from staff. We may be asked to leave without a refund if we don’t.',
				],
			},
			{
				h: '4. I accept the risks',
				p: [
					'I take part of my own free will and accept all risks of using the sauna, the hot tub, the shock bucket and the rest of the premises, known and unknown, for myself and for my group.',
				],
			},
			{
				h: '5. Release of liability',
				p: [
					`To the fullest extent the law allows, I release ${name}, its owners, staff and landlord from any claim for injury, illness, death, or loss of or damage to property that comes from using the sauna, the hot tub or the premises, including claims based on their ordinary negligence. I will not sue them for such claims, and I will cover any claim one of my guests brings against them. This release does not cover gross negligence or deliberate wrongdoing.`,
				],
			},
			{
				h: '6. Belongings and damage',
				p: [
					'We are not responsible for lost, stolen or damaged personal belongings. I will pay for any damage my group causes to the sauna, the hot tub or the premises beyond normal use.',
				],
			},
			{
				h: '7. Medical help',
				p: [
					'If someone in my group is hurt or unwell, I allow staff to call emergency services and give first aid. Any cost of that care is ours, not the sauna’s.',
				],
			},
			{
				h: '8. Electronic agreement',
				p: [
					`Ticking "I agree" when booking online counts as my signature. ${name} keeps a record of the date, time and version of the waiver I agreed to. This waiver is governed by the laws of the State of Ohio. If any part of it can't be enforced, the rest still applies.`,
				],
			},
		],
		openPage: 'Open the waiver on its own page',
		backToBooking: 'Back to booking',
	},

	form: {
		title: 'Book online',
		unavailable: 'Online booking is unavailable right now.',
		updating: 'Online booking is being updated right now.',
		callUs: 'Call',
		orSquare: ', or',
		squarePage: 'book on our Square page',
		loading: 'Loading free times…',
		daysError: 'Could not load free times.',
		booked: "You're booked",
		at: 'at',
		/** Shown instead of Square's English service name in other languages; '' keeps Square's. */
		serviceName: (_hours: string) => '',
		hotJacuzzi: 'hot tub',
		paidHead: 'Paid in full:',
		byCard: 'by card',
		paidText: 'Nothing to pay at the sauna. Square\'s booking emails and page may still say "Payment due at appointment": you can ignore that, it can\'t see payments made on our website.',
		receipt: 'Open your receipt',
		receiptNote: "Save or print it now: the receipt isn't emailed to you.",
		total: 'Total',
		toPayAtSauna: 'to pay at the sauna',
		confirmation: (byEmail: boolean) => `Square will send a confirmation${byEmail ? ' by email' : ''} and a reminder by text. Need to change it? Call`,
		another: 'Book another session',
		howLong: 'How long?',
		guests: 'Guests',
		/** Dropdown: "1–8 guests (included)", then "8+1 guests (+$50)"... (Mykyta, Dec 25 2026). */
		guestsLabel: (included: number, extra: number) => (extra ? `${included}+${extra} guests` : `1–${included} guests`),
		included: 'included',
		hotJacuzziCheck: 'Hot tub',
		prevMonth: 'Previous month',
		nextMonth: 'Next month',
		noTimes: 'No free times this month.',
		nextMonthLink: 'See next month',
		startTime: 'Start time',
		payWhenPick: 'pay now or at the sauna',
		payWhenNow: 'paid now online',
		continue: 'Continue',
		changeTime: '‹ Change time',
		firstName: 'First name',
		lastName: 'Last name',
		phone: 'Phone',
		email: 'Email',
		optional: '(optional)',
		anything: 'Anything we should know?',
		payment: 'Payment',
		payNowOnline: 'Pay now online',
		payAtSauna: 'Pay at the sauna',
		pay: (amount: string) => `Pay ${amount}`,
		chargedNote: '(the full total is charged when you book)',
		applePay: 'Pay with Apple Pay',
		orCard: 'or pay with card',
		paying: 'Paying…',
		booking: 'Booking…',
		payAndBook: (amount: string) => `Pay ${amount} and book`,
		waiver: 'Waiver',
		waiverRequired: '(required)',
		waiverScroll: 'Scroll to the end of the waiver to agree.',
		waiverAgree: 'I have read the waiver and agree to it, for myself and for everyone in my group.',
		waiverMissing: 'Please read the waiver to the end and tick "I agree".',
		cancelNote: (phone: string) => `Please cancel or move your booking at least 24 hours before: call ${phone}.`,
		honeypot: 'Website',
		/** 2 h, 2 h 30 min */
		hours: (m: number) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`),
		cardLoadError: 'Could not load the card form. Please call us to book.',
		cardStillLoading: 'The card form is still loading.',
		checkCard: 'Please check your card details.',
		walletFailed: 'The payment did not go through. Please try again or use a card.',
		bookingFailed: 'Booking failed. Please try again or call us.',
		unreachable: 'Could not reach the booking system. Please try again or call us.',
	},

	/**
	 * Messages from the booking server (worker/), which always answers in English, sentence by
	 * sentence. Other languages map each English sentence to their own; English needs none.
	 */
	serverSentences: {} as Record<string, string>,
};

export type Dict = typeof en;
