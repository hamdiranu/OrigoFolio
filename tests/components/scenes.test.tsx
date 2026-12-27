import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SiteBackground from "@/components/SiteBackground";
import { startFrameRateWatchdog, usePerfTier } from "@/lib/perf";

// jsdom can't draw 3D, so these check what each scene is asked to do
vi.mock("@designcodeio/threeui/components/TempleNightScene", () => ({
  TempleNightScene: () => <div>live temple</div>,
}));
vi.mock("@/lib/perf", () => ({
  usePerfTier: vi.fn(),
  startFrameRateWatchdog: vi.fn(),
}));

const stopWatchdog = vi.fn();

beforeEach(() => {
  vi.mocked(usePerfTier).mockReturnValue("high");
  vi.mocked(startFrameRateWatchdog).mockReset().mockReturnValue(stopWatchdog);
  stopWatchdog.mockReset();
});

describe("SiteBackground", () => {
  it("starts the live temple once the browser is idle", async () => {
    let idle = () => {};
    const cancel = vi.fn();
    vi.stubGlobal("requestIdleCallback", (callback: () => void) => {
      idle = callback;
      return 7;
    });
    vi.stubGlobal("cancelIdleCallback", cancel);
    const { unmount } = render(<SiteBackground />);
    expect(screen.queryByText("live temple")).toBeNull();
    expect(startFrameRateWatchdog).not.toHaveBeenCalled();

    act(() => idle());
    expect(await screen.findByText("live temple")).toBeInTheDocument();
    expect(startFrameRateWatchdog).toHaveBeenCalledOnce();

    unmount();
    expect(cancel).toHaveBeenCalledWith(7);
    expect(stopWatchdog).toHaveBeenCalledOnce();
  });

  it("waits a moment in browsers that can't report being idle", () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestIdleCallback", undefined);
    const { unmount } = render(<SiteBackground />);
    act(() => void vi.advanceTimersByTime(599));
    expect(startFrameRateWatchdog).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(startFrameRateWatchdog).toHaveBeenCalledOnce();
    unmount();
  });

  it("keeps the still picture on the lowest tier", () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestIdleCallback", undefined);
    vi.mocked(usePerfTier).mockReturnValue("minimal");
    const { container } = render(<SiteBackground />);
    act(() => void vi.advanceTimersByTime(5000));
    expect(screen.queryByText("live temple")).toBeNull();
    expect(container.querySelector(".site-background__static")).not.toBeNull();
  });
});
