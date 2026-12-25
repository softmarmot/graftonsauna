// Site content: session cards, menu, FAQ, testimonials.
// Prices, guests and contact details come from Square (see site.svelte.ts); answers that
// quote them are getters, so they update when the live values load.
import { pricing, site } from './site.svelte';

type Pricing = typeof pricing;

/** "8 guests included; up to 12 with extra guests at $50 each" from the Square prices. */
export function guestsLine(p: Pricing = pricing) {
  return `${p.includedGuests} guests included; up to ${p.maxGuests} with extra guests at $${p.extraGuest} each`;
}

/** "Book 2 to 6 hours. The price covers up to 8 guests, ..." from the Square prices. */
export function pricingSummary(p: Pricing = pricing) {
  const first = p.lengths[0], last = p.lengths[p.lengths.length - 1];
  const span = first && last && first.hours !== last.hours ? `${first.hours} to ${last.hours} hours` : `${first?.hours ?? 2} hours`;
  return `Book ${span}. The price covers up to ${p.includedGuests} guests. Bringing more? Each extra guest is $${p.extraGuest}, up to ${p.maxGuests} in total. The hot jacuzzi is $${p.jacuzzi} more.`;
}

/** The three pricing cards, built from the Square prices. */
export function buildSessions(p: Pricing = pricing) {
  const first = p.lengths[0] ?? { hours: 2, price: 0 };
  const longer = p.lengths.slice(1).map((l) => `${l.hours} h $${l.price}`).join(' · ');
  return [
    {
      name: 'Private Sauna',
      price: first.price,
      unit: `${first.hours} hours`,
      extra: longer,
      guests: `1–${p.includedGuests} guests included`,
      blurb: 'The whole room is yours: a hot electric sauna, an ice-cold bucket shower and a quiet place to rest between rounds.',
      includes: ['Electric sauna, 170–195°F', 'Shock bucket (bucket shower)', 'Water and herbal tea', 'Pay online or at the sauna'],
      featured: false,
    },
    {
      name: 'Sauna & Jacuzzi',
      price: first.price + p.jacuzzi,
      unit: `${first.hours} hours`,
      extra: `Hot jacuzzi +$${p.jacuzzi} on any length`,
      guests: `1–${p.includedGuests} guests included`,
      blurb: 'Everything in the private session, plus the hot jacuzzi heated and waiting for your group.',
      includes: ['Everything in Private Sauna', 'Hot jacuzzi, 102°F', 'Ready when you arrive', 'Pay online or at the sauna'],
      featured: true,
    },
    {
      name: 'Bigger Group',
      price: p.extraGuest,
      unit: 'extra guest',
      extra: `Guest ${p.includedGuests + 1} to ${p.maxGuests}, on top of the booking price`,
      guests: `${p.includedGuests + 1}–${p.maxGuests} guests`,
      blurb: `The price covers up to ${p.includedGuests} people. Bringing more friends? Add them when you book.`,
      includes: [`+$${p.extraGuest} for each guest over ${p.includedGuests}`, `Same price for any length`, `Up to ${p.maxGuests} people in total`, 'Pay online or at the sauna'],
      featured: false,
    },
  ];
}

// Home-cooked menu (from the client's poster). Everything is cooked to order.
// Prices are not set yet, so none are shown.
export const dishes = [
  { name: 'Khinkali', tagline: 'Juicy and aromatic', desc: 'Georgian dumplings filled with spiced meat and a rich broth inside.', img: 'images/menu/khinkali.jpg' },
  { name: 'Khachapuri', tagline: 'Cheesy delight', desc: 'Boat-shaped bread baked with melted cheese, finished with an egg yolk and butter.', img: 'images/menu/khachapuri.jpg' },
  { name: 'Chebureki', tagline: 'Crisp and tasty', desc: 'Golden fried turnovers with a juicy minced meat filling.', img: 'images/menu/chebureki.jpg' },
  { name: 'Ukrainian borscht', tagline: 'With pampushky', desc: 'Beetroot soup with sour cream and dill, served with soft garlic buns.', img: 'images/menu/borscht.jpg' },
  { name: 'Plov', tagline: 'Fragrant and fluffy', desc: 'Rice slow-cooked with tender meat, carrots, whole garlic and spices.', img: 'images/menu/plov.jpg' },
  { name: 'Home-style zharkoe', tagline: 'Hearty and aromatic', desc: 'Braised meat with potatoes and vegetables, the way it’s made at home.', img: 'images/menu/zharkoe.jpg' },
] as const;

export const platters = [
  { name: 'Platter No. 1', tagline: 'Classic mix', img: 'images/menu/platter-1.jpg' },
  { name: 'Platter No. 2', tagline: 'Hearty and tasty', img: 'images/menu/platter-2.jpg' },
  { name: 'Platter No. 3', tagline: 'Premium choice', img: 'images/menu/platter-3.jpg' },
  { name: 'Platter No. 4', tagline: 'For the whole group', img: 'images/menu/platter-4.jpg' },
  { name: 'Platter No. 5', tagline: 'Festive flavour', img: 'images/menu/platter-5.jpg' },
] as const;

export const kitchenPromises = ['Only fresh ingredients', 'Cooked with heart', 'Quality you can rely on'];

export const faqs = [
  { q: 'What should I bring?', a: 'A swimsuit and a towel, plus water shoes or flip-flops. Water and tea are on us.' },
  { q: 'Is the sauna private?', get a() { return `Yes. Every booking is the whole room, just for your group: ${guestsLine(pricing)}.`; } },
  { q: 'How hot is the sauna?', a: 'Usually between 170°F and 195°F. The electric heater has a basket of stones, so you can pour water for steam and make each round as gentle or as strong as you like.' },
  { q: 'What is a shock bucket?', a: 'A bucket of ice-cold water above your head that you tip over yourself with a pull of the rope. It is the fastest way to cool down between sauna rounds.' },
  { q: 'How long can I book?', get a() { return `${pricing.lengths.map((l) => `${l.hours} hours $${l.price}`).join(', ')}. The whole booked time is yours: we clean the room after you leave. The price covers up to ${pricing.includedGuests} guests; each extra guest is $${pricing.extraGuest}, up to ${pricing.maxGuests} in total. The hot jacuzzi is $${pricing.jacuzzi} more. You can pay by card when you book or pay at the sauna.`; } },
  { q: 'Can we order food?', a: 'Yes. Our home-cooked dishes and festive platters are made to order. Call us at least a day ahead and they will be ready when you arrive.' },
  { q: 'Is swimwear required?', a: 'It is up to your group: every booking is private.' },
  { q: 'Can I come if I am pregnant or have a health condition?', a: 'Please check with your doctor before booking. Heat and cold exposure are not suitable for everyone.' },
  { q: 'What is your cancellation policy?', get a() { return `Please cancel or move your booking at least 24 hours before your visit: call ${site.phone}. You can pay by card when you book or pay at the sauna.`; } },
  { q: 'Is there parking?', a: 'Yes, free parking is on site, right next to the sauna.' },
  { q: 'Can children come?', a: 'Children aged 12 and over are welcome with an adult.' },
];

export const testimonials = [
  { quote: 'The jacuzzi after a proper sauna round. We booked again before we left.', name: 'Anna K.' },
  { quote: 'Spotless, quiet and properly hot. Perfect for a birthday with friends.', name: 'David R.' },
  { quote: 'The shock bucket made me scream, and the borscht afterwards was the best I’ve had.', name: 'Maria L.' },
];
