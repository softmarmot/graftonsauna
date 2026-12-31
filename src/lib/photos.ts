import { asset } from '$app/paths';

/**
 * The client's own photos, converted from iPhone HEIC to WebP at a few widths
 * (sRGB, metadata and location stripped) and served from static/images/.
 * Each entry gives the smallest file as `src` and every width in `srcset`, so the
 * browser picks the size that fits the layout.
 */
export type LocalPhoto = { src: string; srcset: string };

/** asset() for a path built at runtime (it only type-checks literal file names). */
const file = (path: string) => asset(path as Parameters<typeof asset>[0]);

function local(name: string, widths: number[]): LocalPhoto {
  const url = (w: number) => file(`images/${name}-${w}.webp`);
  return { src: url(widths[0]), srcset: widths.map((w) => `${url(w)} ${w}w`).join(', ') };
}

/** Uncropped versions (long edge 1200/2000 px) for the full-screen viewer. */
export function fullPhoto(name: string): LocalPhoto {
  const url = (l: number) => file(`images/${name}-full-${l}.webp`);
  return { src: url(1200), srcset: `${url(1200)} 1200w, ${url(2000)} 2000w` };
}

const card = [800, 1200, 1600];
const tile = [600, 900, 1200];

export const photos = {
  bucket: local('sauna-bucket', [600, 900, 1200]),
  loungeFireplace: local('lounge-fireplace', card),
  saunaGlassDoor: local('sauna-glass-door', card),
  saunaBenchesHeater: local('sauna-benches-heater', card),
  hotTubLights: local('hot-tub-lights', card),
  saunaEntrance: local('sauna-entrance', tile),
  changingRoom: local('changing-room', tile),
  shower: local('shower', tile),
  loungers: local('loungers', tile),
  kitchen: local('kitchen', tile),
  loungeTv: local('lounge-tv', tile),
} satisfies Record<string, LocalPhoto>;

/**
 * Full-width backgrounds with a separate tall crop for phones (the wide photo
 * cropped to a phone screen would lose the subject).
 */
export const backgrounds = {
  /** Home page ritual band: the sauna benches. */
  saunaBenches: {
    small: asset('images/sauna-benches-tall-900.webp'),
    large: asset('images/sauna-benches-2000.webp'),
    xlarge: asset('images/sauna-benches-2600.webp'),
  },
  /** About page header: the lounge with the loungers and dining table. */
  lounge: {
    small: asset('images/lounge-loungers-tall-900.webp'),
    large: asset('images/lounge-loungers-2000.webp'),
  },
};

/**
 * The client's own clips for PageHero video backgrounds: 720p H.264 MP4, no sound,
 * HDR toned down to SDR, about 1.3 MB each. `smallVideo` is a portrait clip shown
 * on phones held upright; without it phones get the landscape clip, cropped.
 * The poster still (the clip's first frame) shows while it loads, and to visitors
 * who asked for reduced motion or Data Saver.
 */
function clientVideo(name: string, tall?: string) {
  return {
    small: file(`videos/${tall ?? name}.webp`),
    large: file(`videos/${name}.webp`),
    video: [file(`videos/${name}.mp4`)],
    smallVideo: tall ? [file(`videos/${tall}.mp4`)] : undefined,
  };
}

export const clientVideos = {
  /** Slow look around the sauna room. */
  sauna: clientVideo('services-sauna'),
  /** The sauna door from the lounge; phones walk down the hallway. */
  door: clientVideo('contact-door', 'contact-hallway-tall'),
  /** The lounge windows and kitchen door; phones see the dining table. */
  lounge: clientVideo('faq-lounge', 'faq-lounge-tall'),
  /** Menu ("Homemade treats"): fire in the outdoor brick oven, always forward; the
   *  last second crossfades into the first so the loop has no jump. Phones get a portrait crop. */
  treats: clientVideo('menu-treats', 'menu-treats-tall'),
};
