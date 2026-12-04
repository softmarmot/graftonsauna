<!--
	Floating steam: large, very faint, soft-edged wisps that rise, swell and fade.
	Place inside a positioned, overflow-hidden section, above the background and
	below the content. Only transform/opacity animate, so it stays cheap on
	phones; hidden for visitors who prefer reduced motion.
-->
<div class="steam" aria-hidden="true"><span></span><span></span><span></span><span></span></div>

<style>
	.steam { position: absolute; inset: 0; z-index: 1; overflow: hidden; pointer-events: none; }
	.steam span {
		position: absolute; bottom: -30%; width: 46vmax; height: 46vmax; border-radius: 50%;
		background: radial-gradient(closest-side, rgba(247, 243, 234, 0.16), rgba(247, 243, 234, 0.06) 55%, transparent);
		opacity: 0; animation: steam 18s ease-in-out infinite;
	}
	.steam span:nth-child(1) { left: 2%; animation-delay: 0s; }
	.steam span:nth-child(2) { left: 30%; animation-delay: -4.5s; animation-duration: 21s; }
	.steam span:nth-child(3) { left: 55%; animation-delay: -9s; }
	.steam span:nth-child(4) { left: 72%; animation-delay: -13.5s; animation-duration: 23s; }
	@keyframes steam {
		0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.7); }
		25% { opacity: 1; }
		70% { opacity: 0.6; }
		100% { opacity: 0; transform: translate3d(4vw, -70vh, 0) scale(1.25); }
	}
	@media (prefers-reduced-motion: reduce) { .steam { display: none; } }
</style>
