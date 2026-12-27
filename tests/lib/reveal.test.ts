import { describe, expect, it, vi } from "vitest";

import { controlFrames, intersect, isObserved } from "../helpers/browser";

const setFonts = (fonts: unknown) =>
  Object.defineProperty(document, "fonts", { value: fonts, configurable: true });

/** Loads reveal.ts fresh, with the font under the test's control. */
async function load(fonts: unknown = { load: () => Promise.resolve([]) }) {
  setFonts(fonts);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const frames = controlFrames();
  vi.resetModules();
  const reveal = await import("@/lib/reveal");
  /** Lets the font settle, then draws the frame that starts the fades. */
  const openGate = async () => {
    await vi.advanceTimersByTimeAsync(0);
    frames.run();
  };
  return { ...reveal, frames, openGate };
}

const isRevealed = (element: Element) =>
  element.classList.contains("is-revealed");

describe("revealRef", () => {
  it("fades an element in the first time it is seen", async () => {
    const { revealRef, openGate } = await load();
    const element = document.createElement("p");
    revealRef(element);
    await openGate();
    expect(isRevealed(element)).toBe(false);

    intersect(element, false);
    expect(isRevealed(element)).toBe(false);
    intersect(element, true);
    expect(isRevealed(element)).toBe(true);
    expect(isObserved(element)).toBe(false);
  });

  it("holds everything back until the font is in", async () => {
    const { revealRef, openGate } = await load();
    const early = document.createElement("p");
    revealRef(early);
    expect(isObserved(early)).toBe(false);

    await openGate();
    expect(isObserved(early)).toBe(true);
    const late = document.createElement("p");
    revealRef(late);
    expect(isObserved(late)).toBe(true);
  });

  it("doesn't wait longer than 1.2 seconds for the font", async () => {
    const { revealRef, frames } = await load({
      load: () => new Promise(() => {}),
    });
    const element = document.createElement("p");
    revealRef(element);
    await vi.advanceTimersByTimeAsync(1199);
    frames.run();
    expect(isObserved(element)).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    frames.run();
    expect(isObserved(element)).toBe(true);
  });

  it.each([
    ["the font fails to load", { load: () => Promise.reject(new Error("404")) }],
    // null, as undefined would get load()'s default: a font API that works
    ["the browser has no font API", null],
  ])("still reveals when %s", async (_, fonts) => {
    const { revealRef, openGate } = await load(fonts);
    const element = document.createElement("p");
    revealRef(element);
    await openGate();
    expect(isObserved(element)).toBe(true);
  });

  it("shows everything at once in a browser that can't watch scrolling", async () => {
    const { revealRef } = await load();
    vi.stubGlobal("IntersectionObserver", undefined);
    const element = document.createElement("p");
    revealRef(element);
    expect(isRevealed(element)).toBe(true);
  });

  it("lets go of an element that leaves the page", async () => {
    const { revealRef, openGate } = await load();
    const removedEarly = document.createElement("p");
    revealRef(removedEarly)?.();
    await openGate();
    expect(isObserved(removedEarly)).toBe(false);

    const removedLate = document.createElement("p");
    const release = revealRef(removedLate);
    release?.();
    expect(isObserved(removedLate)).toBe(false);
  });

  it("ignores an empty ref", async () => {
    const { revealRef } = await load();
    expect(revealRef(null)).toBeUndefined();
  });
});

describe("revealDelay", () => {
  it("passes the delay to the stylesheet", async () => {
    const { revealDelay } = await load();
    expect(revealDelay(120)).toEqual({ "--reveal-delay": "120ms" });
  });
});
