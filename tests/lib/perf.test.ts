import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { controlFrames } from "../helpers/browser";

const STORAGE_KEY = "origofolio:perf-tier";

interface Device {
  cores?: number;
  memory?: number;
  saveData?: boolean;
  /** What the graphics driver calls itself; null when it won't say. */
  renderer?: string | null;
  webgl?: "webgl2" | "webgl" | "none" | "throws";
}

const loseContext = vi.fn();

/** Describes the visitor's device, then loads perf.ts fresh on it. */
async function visitWith(device: Device = {}, search = "/") {
  // spread, not defaults: an explicit undefined has to stay undefined
  const { cores, memory, saveData, renderer, webgl } = {
    cores: 16,
    memory: 16,
    saveData: false,
    renderer: "NVIDIA GeForce",
    webgl: "webgl2",
    ...device,
  };
  const define = (name: string, value: unknown) =>
    Object.defineProperty(navigator, name, { value, configurable: true });
  define("hardwareConcurrency", cores);
  define("deviceMemory", memory);
  define("connection", { saveData });

  const gl = {
    getParameter: () => renderer,
    getExtension: (name: string) => {
      if (name === "WEBGL_lose_context") return { loseContext };
      return renderer === null ? null : { UNMASKED_RENDERER_WEBGL: 1 };
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    type: string
  ) => {
    if (webgl === "throws") throw new Error("blocked");
    return type === webgl ? gl : null;
  }) as never);

  history.replaceState(null, "", search);
  vi.resetModules();
  return import("@/lib/perf");
}

beforeEach(() => loseContext.mockClear());

describe("choosing a tier from the device", () => {
  it.each<[string, Device, string]>([
    ["a strong machine", {}, "high"],
    ["older WebGL only", { webgl: "webgl" }, "high"],
    ["a driver that won't name itself", { renderer: null }, "high"],
    ["four cores", { cores: 4 }, "low"],
    ["4 GB of memory", { memory: 4 }, "low"],
    ["data saver on", { saveData: true }, "low"],
    ["two cores", { cores: 2 }, "minimal"],
    ["2 GB of memory", { memory: 2 }, "minimal"],
    ["no WebGL", { webgl: "none" }, "minimal"],
    ["WebGL that throws", { webgl: "throws" }, "minimal"],
    ["a software renderer", { renderer: "Google SwiftShader" }, "minimal"],
  ])("%s", async (_, device, expected) => {
    const { getPerfTier } = await visitWith(device);
    expect(getPerfTier()).toBe(expected);
    expect(document.documentElement.dataset.perf).toBe(expected);
    expect(globalThis.__templeLowPower).toBe(expected !== "high");
  });

  it("assumes a capable machine when the browser reports nothing", async () => {
    const { getPerfTier } = await visitWith({
      cores: undefined,
      memory: undefined,
    });
    expect(getPerfTier()).toBe("high");
  });

  it("gives the graphics context it tested with straight back", async () => {
    await visitWith();
    expect(loseContext).toHaveBeenCalledOnce();
  });
});

describe("remembering and overriding", () => {
  it("starts from a remembered step down", async () => {
    localStorage.setItem(STORAGE_KEY, "low");
    expect((await visitWith()).getPerfTier()).toBe("low");
  });

  it("never lets a remembered tier raise a weak device", async () => {
    localStorage.setItem(STORAGE_KEY, "low");
    expect((await visitWith({ cores: 2 })).getPerfTier()).toBe("minimal");
  });

  it("ignores a remembered value it doesn't know", async () => {
    localStorage.setItem(STORAGE_KEY, "ultra");
    expect((await visitWith()).getPerfTier()).toBe("high");
  });

  it("obeys ?perf= and remembers it", async () => {
    expect((await visitWith({}, "/?perf=minimal")).getPerfTier()).toBe("minimal");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("minimal");
  });

  it("forgets a step down with ?perf=high", async () => {
    localStorage.setItem(STORAGE_KEY, "minimal");
    expect((await visitWith({}, "/?perf=high")).getPerfTier()).toBe("high");
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("still works when storage is blocked", async () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    expect((await visitWith()).getPerfTier()).toBe("high");
    expect((await visitWith({}, "/?perf=low")).getPerfTier()).toBe("low");
  });
});

describe("the frame rate watchdog", () => {
  const SETTLE_MS = 5000;

  async function watch(device?: Device, search?: string) {
    const perf = await visitWith(device, search);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const frames = controlFrames();
    const stop = perf.startFrameRateWatchdog();
    return { ...perf, frames, stop };
  }

  const setHidden = (hidden: boolean) => {
    Object.defineProperty(document, "hidden", {
      value: hidden,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  };

  it("waits for the page to settle before judging it", async () => {
    const { frames } = await watch();
    vi.advanceTimersByTime(SETTLE_MS - 1);
    expect(frames.pending()).toBe(0);
    vi.advanceTimersByTime(1);
    expect(frames.pending()).toBe(1);
  });

  it("leaves a smooth page alone, then stops watching", async () => {
    const { frames, getPerfTier } = await watch();
    vi.advanceTimersByTime(SETTLE_MS);
    frames.run(3 * 91 - 1, 16);
    expect(frames.pending()).toBe(1);
    frames.run(1, 16);
    expect(frames.pending()).toBe(0);
    expect(getPerfTier()).toBe("high");
  });

  it("steps down once per slow window until the lowest tier", async () => {
    const { frames, getPerfTier } = await watch();
    vi.advanceTimersByTime(SETTLE_MS);
    frames.run(30, 100);
    expect(getPerfTier()).toBe("low");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("low");
    expect(document.documentElement.dataset.perf).toBe("low");

    vi.advanceTimersByTime(SETTLE_MS);
    frames.run(30, 100);
    expect(getPerfTier()).toBe("minimal");

    vi.advanceTimersByTime(SETTLE_MS);
    expect(frames.pending()).toBe(0);
  });

  it("doesn't count the time a machine spent asleep", async () => {
    const { frames, getPerfTier } = await watch();
    vi.advanceTimersByTime(SETTLE_MS);
    frames.run(10, 16);
    // enough of them to fill a window, if they were counted
    frames.run(60, 60_000);
    expect(getPerfTier()).toBe("high");
  });

  it("pauses in a background tab and starts over on return", async () => {
    const { frames, getPerfTier } = await watch();
    vi.advanceTimersByTime(SETTLE_MS);
    frames.run(20, 100);

    setHidden(true);
    expect(frames.pending()).toBe(0);
    setHidden(false);
    vi.advanceTimersByTime(SETTLE_MS);
    frames.run(10, 100);
    expect(getPerfTier()).toBe("high");
  });

  it("stops when asked", async () => {
    const { frames, stop } = await watch();
    vi.advanceTimersByTime(SETTLE_MS);
    stop();
    expect(frames.pending()).toBe(0);
    setHidden(false);
    vi.advanceTimersByTime(SETTLE_MS);
    expect(frames.pending()).toBe(0);
  });

  it.each([
    ["the tier was chosen in the address", {}, "/?perf=high"],
    ["there is nothing left to turn off", { cores: 2 }, "/"],
  ])("does nothing when %s", async (_, device, search) => {
    const { frames, stop } = await watch(device, search);
    vi.advanceTimersByTime(SETTLE_MS);
    expect(frames.pending()).toBe(0);
    expect(stop).not.toThrow();
  });

  it("tells components when the tier changes", async () => {
    const { frames, usePerfTier } = await watch();
    const { result, unmount } = renderHook(() => usePerfTier());
    expect(result.current).toBe("high");
    act(() => {
      vi.advanceTimersByTime(SETTLE_MS);
      frames.run(30, 100);
    });
    expect(result.current).toBe("low");
    unmount();
  });
});
