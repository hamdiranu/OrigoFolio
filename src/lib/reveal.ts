import type { CSSProperties } from "react";

/**
 * Scroll-in fade for text and cards.
 *
 * Elements carry `.reveal` (fade + rise), `.reveal reveal--down` (fade + drop)
 * or `.reveal reveal--fade` (opacity only), plus `ref={revealRef}`. They start
 * hidden in CSS and get `.is-revealed` the first time they enter the viewport;
 * the transition itself is pure CSS on opacity and `translate`, so it runs on
 * the compositor and costs the main thread nothing.
 *
 * `translate` rather than `transform` on purpose: it composes with whatever
 * transform an element already has (the navbar's centring, for one), and a
 * browser too old to know it simply gets the fade.
 *
 * Nothing is revealed until the web font is in, capped at a short wait, so the
 * first thing a visitor sees fades in already in its final typeface instead of
 * appearing in a fallback and swapping.
 */
const FONT_WAIT_MS = 1200;

let observer: IntersectionObserver | null = null;
let gateOpen = false;
const waiting = new Set<Element>();

const show = (element: Element) => element.classList.add("is-revealed");

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries, io) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        show(entry.target);
        io.unobserve(entry.target);
      }
    },
    // fire a little after the edge crosses, so the motion is actually seen
    { rootMargin: "0px 0px -6% 0px", threshold: 0.1 }
  );
  return observer;
}

function observe(element: Element) {
  if (typeof IntersectionObserver === "undefined") {
    show(element);
  } else if (gateOpen) {
    getObserver().observe(element);
  } else {
    waiting.add(element);
  }
}

function openGate() {
  if (gateOpen) return;
  gateOpen = true;
  waiting.forEach((element) => getObserver().observe(element));
  waiting.clear();
}

const fontReady =
  document.fonts?.load('600 1em "Mona Sans"').catch(() => undefined) ??
  Promise.resolve();

Promise.race([
  fontReady,
  new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS)),
]).then(() => {
  // one frame later, so the hidden starting state has been painted and the
  // transition has something to run from
  requestAnimationFrame(openGate);
});

/** Callback ref — share it freely; each element gets its own cleanup. */
export function revealRef(element: Element | null) {
  if (!element) return;
  observe(element);
  return () => {
    waiting.delete(element);
    observer?.unobserve(element);
  };
}

/** Inline style that staggers one element after its neighbours. */
export const revealDelay = (ms: number): CSSProperties =>
  ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;
