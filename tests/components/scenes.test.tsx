import type { ReactNode } from "react";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SiteBackground from "@/components/SiteBackground";
import TechIconCardExperience from "@/components/three/tech-logos/TechIconCardExperience";
import { techStackIcons } from "@/constants";
import { startFrameRateWatchdog, usePerfTier } from "@/lib/perf";
import { intersect } from "../helpers/browser";

// jsdom can't draw 3D, so these check what each scene is asked to do
vi.mock("@designcodeio/threeui/components/TempleNightScene", () => ({
  TempleNightScene: () => <div>live temple</div>,
}));
vi.mock("@react-three/fiber", () => ({
  Canvas: ({
    children,
    ...settings
  }: {
    children: ReactNode;
    dpr: unknown;
    frameloop: string;
  }) => (
    <div data-testid="canvas" data-settings={JSON.stringify(settings)}>
      {children}
    </div>
  ),
}));
vi.mock("@react-three/drei", () => ({
  useGLTF: (path: string) => ({ scene: path }),
  Environment: () => <div>environment</div>,
  Float: ({ children }: { children: ReactNode }) => (
    <div data-testid="float">{children}</div>
  ),
  OrbitControls: () => <div>controls</div>,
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

describe("the 3D skill logos", () => {
  const [model] = techStackIcons;
  const settings = () => JSON.parse(screen.getByTestId("canvas").dataset.settings!);

  beforeEach(() => {
    // React's notes on <group>, <ambientLight> and the like, which are three.js
    // elements to the real Canvas but unknown tags here
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  const scrollToLogo = async () => {
    const { container } = render(<TechIconCardExperience model={model} />);
    const card = container.firstElementChild!;
    expect(screen.queryByTestId("canvas")).toBeNull();
    act(() => intersect(card));
    await screen.findByTestId("canvas");
    return card;
  };

  it("load when they come near, and rest while out of view", async () => {
    const card = await scrollToLogo();
    expect(settings()).toMatchObject({ frameloop: "always", dpr: [1, 1.5] });
    expect(screen.getByText("environment")).toBeInTheDocument();
    expect(screen.getByTestId("float")).toBeInTheDocument();
    act(() => intersect(card, false));
    expect(settings().frameloop).toBe("never");
  });

  it("draw only when needed on a slower device", async () => {
    vi.mocked(usePerfTier).mockReturnValue("low");
    await scrollToLogo();
    expect(settings()).toMatchObject({
      frameloop: "demand",
      dpr: 1,
      gl: { powerPreference: "low-power" },
    });
    expect(screen.queryByText("environment")).toBeNull();
    expect(screen.queryByTestId("float")).toBeNull();
  });

  it("become a plain badge where 3D isn't possible", () => {
    vi.mocked(usePerfTier).mockReturnValue("minimal");
    render(<TechIconCardExperience model={model} />);
    expect(screen.getByText(model.badge)).toBeInTheDocument();
  });
});
