/**
 * Stand-ins for the browser features jsdom leaves out, each with a handle for
 * a test to drive it. tests/setup.ts installs them.
 */
import { vi } from "vitest";

export class FakeIntersectionObserver {
  static active = new Set<FakeIntersectionObserver>();

  readonly targets = new Set<Element>();
  readonly callback: IntersectionObserverCallback;
  readonly options?: IntersectionObserverInit;

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit
  ) {
    this.callback = callback;
    this.options = options;
    FakeIntersectionObserver.active.add(this);
  }

  observe(element: Element) {
    this.targets.add(element);
  }

  unobserve(element: Element) {
    this.targets.delete(element);
  }

  disconnect() {
    this.targets.clear();
    FakeIntersectionObserver.active.delete(this);
  }
}

const observersOf = (element: Element) =>
  [...FakeIntersectionObserver.active].filter(({ targets }) =>
    targets.has(element)
  );

export const isObserved = (element: Element) => observersOf(element).length > 0;

/** Scrolls an element into view, or out of it. */
export function intersect(element: Element, isIntersecting = true) {
  for (const observer of observersOf(element)) {
    observer.callback(
      [{ target: element, isIntersecting } as IntersectionObserverEntry],
      observer as unknown as IntersectionObserver
    );
  }
}

export class FakeResizeObserver {
  static active = new Set<FakeResizeObserver>();
  readonly callback: () => void;

  constructor(callback: () => void) {
    this.callback = callback;
    FakeResizeObserver.active.add(this);
  }

  observe() {}
  unobserve() {}

  disconnect() {
    FakeResizeObserver.active.delete(this);
  }
}

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
export const FINE_POINTER = "(hover:hover) and (pointer:fine)";

class FakeMediaQuery extends EventTarget {
  matches = false;
  readonly media: string;

  constructor(media: string) {
    super();
    this.media = media;
  }

  // the older names, which GSAP still calls
  addListener(listener: () => void) {
    this.addEventListener("change", listener);
  }

  removeListener(listener: () => void) {
    this.removeEventListener("change", listener);
  }
}

const media = new Map<string, FakeMediaQuery>();

export function fakeMatchMedia(query: string) {
  let entry = media.get(query);
  if (!entry) media.set(query, (entry = new FakeMediaQuery(query)));
  return entry as unknown as MediaQueryList;
}

export function setMedia(query: string, matches: boolean) {
  const entry = fakeMatchMedia(query) as unknown as FakeMediaQuery;
  entry.matches = matches;
  entry.dispatchEvent(new Event("change"));
}

export function resetBrowser() {
  FakeIntersectionObserver.active.clear();
  FakeResizeObserver.active.clear();
  media.clear();
}

/**
 * Takes over requestAnimationFrame, so a test decides how many frames are
 * drawn and how long each one takes.
 */
export function controlFrames() {
  let now = 1000;
  let nextId = 1;
  const queue = new Map<number, FrameRequestCallback>();

  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    queue.set(nextId, callback);
    return nextId++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => queue.delete(id));

  return {
    pending: () => queue.size,
    run(count = 1, msPerFrame = 16) {
      for (let i = 0; i < count; i++) {
        now += msPerFrame;
        const callbacks = [...queue.values()];
        queue.clear();
        callbacks.forEach((callback) => callback(now));
      }
    },
  };
}

/** Gives an element a size and place, which jsdom never does by itself. */
export function placeAt(
  element: Element,
  { left = 0, top = 0, width = 0, height = 0 }
) {
  element.getBoundingClientRect = () => new DOMRect(left, top, width, height);
}

export function scrollPageTo(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
}
