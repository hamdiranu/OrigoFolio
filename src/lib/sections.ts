import type { ComponentType } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Below-the-fold sections are split into their own chunks and only mounted
 * once the visitor scrolls near them (see LazySection). This module owns the
 * loaded components and the "mount everything now" switch that in-page
 * navigation needs.
 */
export type SectionLoader = () => Promise<{ default: ComponentType }>;

const loaded = new Map<SectionLoader, ComponentType>();
const inflight = new Map<SectionLoader, Promise<ComponentType>>();

export function getLoadedSection(load: SectionLoader) {
  return loaded.get(load);
}

export function loadSection(load: SectionLoader): Promise<ComponentType> {
  const done = loaded.get(load);
  if (done) return Promise.resolve(done);

  let pending = inflight.get(load);
  if (!pending) {
    pending = load().then((module) => {
      loaded.set(load, module.default);
      inflight.delete(load);
      return module.default;
    });
    inflight.set(load, pending);
  }
  return pending;
}

let mountAll = false;
const mountAllListeners = new Set<() => void>();

export function isMountAll() {
  return mountAll;
}

export function onMountAll(listener: () => void) {
  mountAllListeners.add(listener);
  return () => {
    mountAllListeners.delete(listener);
  };
}

/**
 * Mounts every section at once. Jumping to an anchor needs the real layout
 * above it — otherwise the target moves while a smooth scroll is still
 * heading for where it used to be.
 */
export function mountAllSections() {
  if (mountAll) return;
  mountAll = true;
  mountAllListeners.forEach((listener) => listener());
}

let refreshTimer = 0;
let deepestMounted = -1;

/**
 * A section has just replaced its placeholder, which moves everything below
 * it. ScrollTrigger positions only go stale if something below was already
 * mounted — scrolling down mounts in order, and an anchor jump mounts all of
 * them in one commit, so neither needs it. It's the out-of-order case, such as
 * a reload that restores a deep scroll position and then scrolls back up.
 *
 * Kept that narrow on purpose: refresh() saves and restores the scroll
 * position, which cancels any smooth scroll that is still running.
 */
export function noteSectionMounted(order: number) {
  if (order > deepestMounted) {
    deepestMounted = order;
    return;
  }
  clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 250);
}

/** Drop a pending re-measure so it can't cut a smooth scroll short. */
export function cancelScrollTriggerRefresh() {
  clearTimeout(refreshTimer);
}
