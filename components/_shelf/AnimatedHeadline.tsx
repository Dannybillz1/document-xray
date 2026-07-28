'use client'
/**
 * Landing headline: an x-ray scanline sweeps left→right, unveiling the words
 * as it passes; "glow" blooms as the beam crosses it, then settles into a slow
 * breathing glow. Plays once, lands in ~1.6s.
 *
 * Built on CSS animations rather than JS-driven ones, deliberately: the base
 * style is the FINAL, fully-visible state, and the keyframes animate *from*
 * hidden using `animation-fill-mode: backwards`. If animations are disabled,
 * blocked, or fail for any reason, the headline simply renders — a broken
 * animation can never leave the page's main heading invisible.
 */

const CSS = `
@keyframes xray-headline-reveal {
  from { clip-path: inset(0 100% 0 0); }
  to   { clip-path: inset(0 0 0 0); }
}
@keyframes xray-headline-sweep {
  from { left: -8%;  opacity: 0; }
  6%   { opacity: 1; }
  90%  { opacity: 1; }
  to   { left: 102%; opacity: 0; }
}
@keyframes xray-headline-bloom {
  0%   { text-shadow: 0 0 0 rgba(53, 224, 195, 0); }
  45%  { text-shadow: 0 0 24px rgba(53, 224, 195, 0.95), 0 0 72px rgba(53, 224, 195, 0.55); }
  100% { text-shadow: 0 0 12px rgba(53, 224, 195, 0.35), 0 0 34px rgba(53, 224, 195, 0.18); }
}
@keyframes xray-headline-breathe {
  0%, 100% { text-shadow: 0 0 12px rgba(53, 224, 195, 0.35), 0 0 34px rgba(53, 224, 195, 0.18); }
  50%      { text-shadow: 0 0 18px rgba(53, 224, 195, 0.55), 0 0 52px rgba(53, 224, 195, 0.28); }
}

.xray-headline {
  animation: xray-headline-reveal 1.15s cubic-bezier(0.6, 0, 0.3, 1) 0.15s backwards;
}
.xray-headline-beam {
  animation: xray-headline-sweep 1.15s cubic-bezier(0.6, 0, 0.3, 1) 0.15s backwards;
}
.xray-headline-glow {
  /* Base is the settled glow; bloom runs once, then breathing takes over. */
  text-shadow: 0 0 12px rgba(53, 224, 195, 0.35), 0 0 34px rgba(53, 224, 195, 0.18);
  animation:
    xray-headline-bloom 0.65s ease-out 0.95s backwards,
    xray-headline-breathe 4.5s ease-in-out 1.9s infinite;
}

@media (prefers-reduced-motion: reduce) {
  .xray-headline,
  .xray-headline-beam,
  .xray-headline-glow {
    animation: none;
  }
  .xray-headline-beam { display: none; }
}
`

export function AnimatedHeadline() {
  return (
    <>
      <style>{CSS}</style>
      <h2 className="xray-headline relative mx-auto mt-5 w-fit font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
        Interrogate a PDF.
        <br />
        <span className="text-xray">
          Watch the evidence <span className="xray-headline-glow">glow.</span>
        </span>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="xray-headline-beam absolute bottom-[-8%] top-[-8%] w-12">
            {/* soft halo around the beam */}
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-xray/25 to-transparent blur-[6px]" />
            {/* bright scan core */}
            <span className="absolute bottom-0 left-1/2 top-0 w-[2px] -translate-x-1/2 bg-xray/90 shadow-[0_0_18px_rgba(53,224,195,0.9)]" />
          </span>
        </span>
      </h2>
    </>
  )
}
