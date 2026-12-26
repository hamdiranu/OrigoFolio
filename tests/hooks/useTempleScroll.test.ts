import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useTempleScroll } from "@/hooks/useTempleScroll";
import {
  REDUCED_MOTION,
  controlFrames,
  scrollPageTo,
  setMedia,
} from "../helpers/browser";

const progress = () => globalThis.__templeScrollProgress;
const setPageHeight = (height: number) =>
  Object.defineProperty(document.documentElement, "scrollHeight", {
    value: height,
    configurable: true,
  });

describe("useTempleScroll", () => {
  let frames: ReturnType<typeof controlFrames>;

  beforeEach(() => {
    frames = controlFrames();
    setPageHeight(window.innerHeight + 1000);
  });

  it("reports how far down the page is, from 0 to 1", () => {
    renderHook(() => useTempleScroll());
    expect(progress()).toBe(0);
    scrollPageTo(250);
    frames.run();
    expect(progress()).toBe(0.25);
    // rubber-band scrolling can go past either end
    scrollPageTo(5000);
    frames.run();
    expect(progress()).toBe(1);
    scrollPageTo(-50);
    frames.run();
    expect(progress()).toBe(0);
  });

  it("updates once per frame however often scroll fires", () => {
    renderHook(() => useTempleScroll());
    scrollPageTo(100);
    scrollPageTo(200);
    scrollPageTo(300);
    expect(frames.pending()).toBe(1);
    expect(progress()).toBe(0);
    frames.run();
    expect(progress()).toBe(0.3);
  });

  it("stays at 0 on a page too short to scroll", () => {
    setPageHeight(window.innerHeight);
    renderHook(() => useTempleScroll());
    expect(progress()).toBe(0);
  });

  it("measures again when the window is resized", () => {
    scrollPageTo(500);
    renderHook(() => useTempleScroll());
    expect(progress()).toBe(0.5);
    setPageHeight(window.innerHeight + 2000);
    window.dispatchEvent(new Event("resize"));
    frames.run();
    expect(progress()).toBe(0.25);
  });

  it("holds the camera still for visitors who prefer less motion", () => {
    renderHook(() => useTempleScroll());
    scrollPageTo(500);
    frames.run();
    setMedia(REDUCED_MOTION, true);
    expect(progress()).toBe(0);
    scrollPageTo(700);
    frames.run();
    expect(progress()).toBe(0);

    setMedia(REDUCED_MOTION, false);
    expect(progress()).toBe(0.7);
  });

  it("resets when it is removed", () => {
    scrollPageTo(500);
    const { unmount } = renderHook(() => useTempleScroll());
    unmount();
    expect(progress()).toBe(0);
    scrollPageTo(700);
    expect(frames.pending()).toBe(0);
  });
});
