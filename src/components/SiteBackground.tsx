import { lazy, Suspense, useEffect, useState } from "react";

import { startFrameRateWatchdog, usePerfTier } from "@/lib/perf";

// three.js and the temple renderer are the heaviest code on the page, so they
// arrive in their own chunk rather than holding up the first paint
const TempleNightScene = lazy(() =>
  import("@designcodeio/threeui/components/TempleNightScene").then((m) => ({
    default: m.TempleNightScene,
  }))
);

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * Page-wide backdrop: a static painted night sky, with the Kage temple world
 * fading in over it once the hero copy has had its moment.
 *
 * Building the temple generates every texture procedurally on the main thread,
 * which on an older machine is a long freeze. Starting it on idle keeps that
 * freeze away from the first paint and the intro fade. On the "minimal" tier
 * it never starts at all and the static sky is the whole backdrop.
 */
const SiteBackground = () => {
  const tier = usePerfTier();
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const w = window as IdleWindow;
    if (w.requestIdleCallback) {
      const handle = w.requestIdleCallback(() => setStarted(true), {
        timeout: 1500,
      });
      return () => w.cancelIdleCallback?.(handle);
    }
    const timer = window.setTimeout(() => setStarted(true), 600);
    return () => clearTimeout(timer);
  }, []);

  // judge the frame rate only once the scene that costs the most is running
  useEffect(() => {
    if (!started) return;
    return startFrameRateWatchdog();
  }, [started]);

  return (
    <div className="site-background" aria-hidden="true">
      <div className="site-background__static" />
      {started && tier !== "minimal" && (
        <Suspense fallback={null}>
          {/* keyed on tier: a step down rebuilds the scene in low mode */}
          <TempleNightScene key={tier} />
        </Suspense>
      )}
      <div className="site-background__scrim" />
    </div>
  );
};

export default SiteBackground;
