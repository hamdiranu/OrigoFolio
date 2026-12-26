import { useSyncExternalStore } from "react";

/**
 * How much rendering this device can afford.
 *
 * - high:    everything on — full temple backdrop, glass blur, live 3D cards.
 * - low:     temple renders in its own low-quality mode without the post chain
 *            at 1x resolution, glass panels drop backdrop blur, the 3D cards
 *            render once instead of every frame, and the 11 MB desk model
 *            waits for a click.
 * - minimal: no WebGL at all — a still of the temple, and posters in place of the
 *            3D scenes. For machines with no GPU or a software rasteriser.
 *
 * Starts from static signals (cores, memory, Save-Data, the WebGL renderer),
 * then a frame-rate watchdog steps it down if the page still can't keep up.
 * A step down is remembered, so a slow device doesn't pay for building the
 * heavy scene again on its next visit. `?perf=high|low|minimal` overrides it
 * and `?perf=high` also clears a remembered step down.
 */
export type PerfTier = "high" | "low" | "minimal";

const STORAGE_KEY = "origofolio:perf-tier";
const ORDER: PerfTier[] = ["high", "low", "minimal"];

const isTier = (value: unknown): value is PerfTier =>
  typeof value === "string" && (ORDER as string[]).includes(value);

const lower = (a: PerfTier, b: PerfTier): PerfTier =>
  ORDER[Math.max(ORDER.indexOf(a), ORDER.indexOf(b))];

interface NavigatorHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

function probeWebGL(): "none" | "software" | "ok" {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ??
      canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "none";

    let verdict: "software" | "ok" = "ok";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (info) {
      const renderer = String(
        gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? ""
      );
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) {
        verdict = "software";
      }
    }
    // hand the context straight back — browsers cap how many can be live
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return verdict;
  } catch {
    return "none";
  }
}

function detectFromDevice(): PerfTier {
  const nav = navigator as Navigator & NavigatorHints;
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;

  const gl = probeWebGL();
  if (gl !== "ok") return "minimal";
  if (cores <= 2 || memory <= 2) return "minimal";
  if (cores <= 4 || memory <= 4 || nav.connection?.saveData) return "low";
  return "high";
}

function readStored(): PerfTier | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isTier(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStored(tier: PerfTier) {
  try {
    if (tier === "high") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, tier);
  } catch {
    // private mode or storage disabled: the step down just isn't remembered
  }
}

function initialTier(): { tier: PerfTier; forced: boolean } {
  const param = new URLSearchParams(location.search).get("perf");
  if (isTier(param)) {
    writeStored(param);
    return { tier: param, forced: true };
  }
  const detected = detectFromDevice();
  const stored = readStored();
  return { tier: stored ? lower(detected, stored) : detected, forced: false };
}

const initial = initialTier();
let current = initial.tier;
const listeners = new Set<() => void>();

function apply(tier: PerfTier) {
  document.documentElement.dataset.perf = tier;
  // read by the patched temple renderer when it builds (see vite.config.ts)
  globalThis.__templeLowPower = tier !== "high";
}

apply(current);

declare global {
  // eslint-disable-next-line no-var
  var __templeLowPower: boolean | undefined;
}

export function getPerfTier(): PerfTier {
  return current;
}

function setPerfTier(tier: PerfTier) {
  if (tier === current) return;
  current = tier;
  apply(tier);
  writeStored(tier);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePerfTier(): PerfTier {
  return useSyncExternalStore(subscribe, getPerfTier, getPerfTier);
}

/**
 * Watches real frame times and steps the tier down when the page can't hold
 * roughly 24 fps. The temple renderer already shrinks its own resolution under
 * load, so this only trips once that has run out of room. Each window waits
 * for things to settle first, skips time spent in a background tab, and the
 * watchdog stops after a few healthy windows so it costs nothing afterwards.
 */
export function startFrameRateWatchdog() {
  if (initial.forced || current === "minimal") return () => {};

  // the temple's own resolution scaler only starts after ~2.2 s of frames and
  // then steps every ~0.9 s, so give it the first turn: a borderline machine
  // it can rescue by rendering smaller shouldn't be stepped down here
  const SETTLE_MS = 5000;
  // a window closes at 90 frames, or after 2.5 s if it has at least 15 — so a
  // machine stuck at 8 fps is judged in seconds rather than after 90 frames
  const WINDOW_FRAMES = 90;
  const WINDOW_MS = 2500;
  const MIN_FRAMES = 15;
  const SLOW_FRAME_MS = 1000 / 24;
  const HEALTHY_WINDOWS_TO_STOP = 3;

  let raf = 0;
  let settleTimer = 0;
  let last = 0;
  let windowStart = 0;
  let samples: number[] = [];
  let healthy = 0;
  let stopped = false;

  const median = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };

  const tick = (now: number) => {
    raf = 0;
    if (stopped) return;
    // a hidden tab resets the window (see onVisibility); a gap this long means
    // the thread was parked (a debugger, the machine sleeping), so drop it.
    // Shorter gaps are real frames, however slow — a machine drawing under
    // 1 fps is exactly the one that must be caught.
    if (last && now - last < 4000) samples.push(now - last);
    last = now;
    windowStart ||= now;

    const windowDone =
      samples.length >= WINDOW_FRAMES ||
      (now - windowStart >= WINDOW_MS && samples.length >= MIN_FRAMES);

    if (windowDone) {
      const slow = median(samples) > SLOW_FRAME_MS;
      samples = [];
      last = 0;
      windowStart = 0;
      if (slow) {
        healthy = 0;
        setPerfTier(ORDER[ORDER.indexOf(current) + 1]);
        // nothing further to shed once at the floor
        if (current === "minimal") {
          stop();
          return;
        }
        // the rebuilt scene needs its own settling time before it's judged
        settle();
        return;
      }
      if (++healthy >= HEALTHY_WINDOWS_TO_STOP) {
        stop();
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  };

  const settle = () => {
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      if (!stopped && !raf) raf = requestAnimationFrame(tick);
    }, SETTLE_MS);
  };

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
      samples = [];
      last = 0;
      windowStart = 0;
    } else if (!stopped) {
      settle();
    }
  };

  function stop() {
    stopped = true;
    cancelAnimationFrame(raf);
    clearTimeout(settleTimer);
    document.removeEventListener("visibilitychange", onVisibility);
  }

  document.addEventListener("visibilitychange", onVisibility);
  settle();
  return stop;
}
