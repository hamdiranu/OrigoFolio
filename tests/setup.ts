import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

import {
  FakeIntersectionObserver,
  FakeResizeObserver,
  fakeMatchMedia,
  resetBrowser,
} from "./helpers/browser";

// A test that forgets to replace a request fails here instead of reaching
// EmailJS or Claude for real.
globalThis.fetch = () =>
  Promise.reject(new Error("Tests must not use the network"));

// Some modules read the browser as they load, so all of this has to be in place
// before a test imports anything. The server function's tests have no window.
if (typeof window !== "undefined") {
  Object.assign(globalThis, {
    IntersectionObserver: FakeIntersectionObserver,
    ResizeObserver: FakeResizeObserver,
    matchMedia: fakeMatchMedia,
  });
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load: () => Promise.resolve([]), ready: Promise.resolve() },
  });
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  HTMLCanvasElement.prototype.getContext = () => null;

  afterEach(() => {
    cleanup();
    resetBrowser();
    localStorage.clear();
    history.replaceState(null, "", "/");
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
