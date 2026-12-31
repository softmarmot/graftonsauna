/** Every background video on the site plays at this speed (Mykyta, Dec 31 2026: 25% slower). */
export const VIDEO_SPEED = 0.75;

/** Svelte action: play the video at VIDEO_SPEED. `defaultPlaybackRate` keeps the
 *  speed when the browser (re)loads a source; `playbackRate` sets it right away. */
export function slowVideo(node: HTMLVideoElement) {
	node.defaultPlaybackRate = VIDEO_SPEED;
	node.playbackRate = VIDEO_SPEED;
}
