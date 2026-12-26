import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTopDock } from "@/hooks/useTopDock";
import {
  FINE_POINTER,
  FakeResizeObserver,
  REDUCED_MOTION,
  controlFrames,
  placeAt,
  setMedia,
} from "../helpers/browser";

const Dock = () => {
  const ref = useTopDock<HTMLElement>();
  return (
    <nav ref={ref} data-testid="dock">
      <a href="#a" data-dock-item>
        A
      </a>
      <a href="#b" data-dock-item>
        B
      </a>
      <a href="#c" data-dock-item>
        C
      </a>
      <button>not an item</button>
    </nav>
  );
};

const Detached = () => {
  useTopDock();
  return null;
};

let frames: ReturnType<typeof controlFrames>;
const dock = () => screen.getByTestId("dock");
const item = (name: string) => screen.getByRole("link", { name });
const near = () => ["A", "B", "C"].map((name) => item(name).dataset.dockNear);
const height = (name: string) => parseFloat(item(name).style.height);

/** Three items, each 100 wide and 40 tall, in a 300-wide bar. */
function renderDock() {
  const view = render(<Dock />);
  placeAt(dock(), { width: 300, height: 50 });
  ["A", "B", "C"].forEach((name, index) =>
    placeAt(item(name), { left: index * 100, width: 100, height: 40 })
  );
  // measured before the sizes above existed, so measure again
  act(() => FakeResizeObserver.active.forEach(({ callback }) => callback()));
  return view;
}

const movePointer = (target: Element | Window, clientX: number, clientY = 20) =>
  fireEvent(
    target,
    new MouseEvent("pointermove", { clientX, clientY, bubbles: true })
  );

beforeEach(() => {
  frames = controlFrames();
  setMedia(FINE_POINTER, true);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
});

describe("useTopDock", () => {
  it("rests at the size it measured", () => {
    renderDock();
    expect(dock().dataset.dockState).toBe("idle");
    expect(dock().style.width).toBe("300px");
    expect(near()).toEqual(["false", "false", "false"]);
  });

  it("grows the item under the cursor most", () => {
    renderDock();
    movePointer(dock(), 150);
    expect(dock().dataset.dockState).toBe("active");
    expect(item("B").dataset.dockNear).toBe("true");
    frames.run(200);
    expect(height("B")).toBeCloseTo(56, 0);
    expect(height("A")).toBeGreaterThan(40);
    expect(height("A")).toBeLessThan(height("B"));
    expect(item("B").style.transform).toBe("translateY(3.5px)");
    expect(dock().dataset.dockMax).toBe("1.00");
  });

  it("settles back when the cursor leaves the bar", () => {
    renderDock();
    movePointer(dock(), 150);
    frames.run(200);
    fireEvent(dock(), new MouseEvent("pointerleave"));
    frames.run(300);
    expect(height("B")).toBe(40);
    expect(dock().dataset.dockState).toBe("idle");
  });

  it.each([
    ["left", -5, 20],
    ["right", 305, 20],
    ["top", 150, -5],
    ["bottom", 150, 60],
  ])("also settles when a fast cursor exits past the %s", (_, x, y) => {
    renderDock();
    movePointer(dock(), 150);
    movePointer(window, 150, 20);
    expect(item("B").dataset.dockNear).toBe("true");
    movePointer(window, x, y);
    expect(near()).toEqual(["false", "false", "false"]);
  });

  it("ignores the cursor elsewhere on the page", () => {
    renderDock();
    movePointer(window, 900, 900);
    expect(dock().dataset.dockState).toBe("idle");
  });

  it("grows the focused item for keyboard users", () => {
    renderDock();
    act(() => item("A").focus());
    expect(dock().dataset.dockState).toBe("focus");
    expect(near()).toEqual(["true", "true", "false"]);

    // moving on inside the bar keeps it lit
    act(() => item("B").focus());
    frames.run();
    expect(item("B").dataset.dockNear).toBe("true");

    act(() => item("B").blur());
    frames.run();
    expect(near()).toEqual(["false", "false", "false"]);
  });

  it("ignores focus on something that isn't an item", () => {
    renderDock();
    act(() => screen.getByRole("button").focus());
    expect(dock().dataset.dockState).toBe("idle");
  });

  it.each([
    ["on a touch screen", () => setMedia(FINE_POINTER, false)],
    ["when less motion is preferred", () => setMedia(REDUCED_MOTION, true)],
    ["on a narrow window", () => vi.stubGlobal("innerWidth", 500)],
  ])("stays still %s", (_, arrange) => {
    arrange();
    renderDock();
    expect(dock().dataset.dockState).toBe("static");
    movePointer(dock(), 150);
    act(() => item("A").focus());
    frames.run(10);
    expect(near()).toEqual(["false", "false", "false"]);
    expect(item("B").style.height).toBe("");
  });

  it("measures again once the font arrives", async () => {
    renderDock();
    placeAt(item("A"), { width: 120, height: 44 });
    await act(async () => {
      await document.fonts.ready;
    });
    movePointer(dock(), 60);
    frames.run(200);
    expect(height("A")).toBeCloseTo(60, 0);
  });

  it("stops completely when removed", async () => {
    const { unmount } = renderDock();
    const element = dock();
    unmount();
    expect(frames.pending()).toBe(0);
    expect(FakeResizeObserver.active.size).toBe(0);
    expect(element.style.width).toBe("");
    await document.fonts.ready;
    expect(element.style.width).toBe("");
  });

  it("does nothing when attached to nothing", () => {
    render(<Detached />);
    expect(frames.pending()).toBe(0);
  });
});
