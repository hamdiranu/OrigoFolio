import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAutoHideNav } from "@/hooks/useAutoHideNav";
import { scrollPageTo } from "../helpers/browser";

const Nav = ({ empty = false }) => {
  const ref = useAutoHideNav<HTMLDivElement>();
  return (
    <div ref={ref} data-testid="wrapper">
      {!empty && (
        <header data-testid="bar">
          <a href="#work">Work</a>
        </header>
      )}
    </div>
  );
};

const wrapper = () => screen.getByTestId("wrapper");
const isHidden = () => wrapper().dataset.hidden === "true";
const scroll = (y: number) => act(() => scrollPageTo(y));
const movePointer = (clientY: number, pointerType = "mouse") =>
  fireEvent(
    window,
    Object.assign(new MouseEvent("pointermove", { clientY }), { pointerType })
  );

describe("useAutoHideNav", () => {
  beforeEach(() => {
    render(<Nav />);
    const bar = screen.getByTestId("bar");
    Object.defineProperty(bar, "offsetTop", { value: 16 });
    Object.defineProperty(bar, "offsetHeight", { value: 60 });
  });

  it("shows the bar at the top of the page and hides it below", () => {
    expect(isHidden()).toBe(false);
    scroll(80);
    expect(isHidden()).toBe(false);
    scroll(81);
    expect(isHidden()).toBe(true);
    scroll(0);
    expect(isHidden()).toBe(false);
  });

  it("brings the bar back when the cursor nears the top", () => {
    scroll(500);
    movePointer(57);
    expect(isHidden()).toBe(true);
    movePointer(56);
    expect(isHidden()).toBe(false);
  });

  it("keeps the bar until the cursor is clear of it", () => {
    scroll(500);
    movePointer(10);
    // the bar ends at 76, plus 24 to spare
    movePointer(100);
    expect(isHidden()).toBe(false);
    movePointer(101);
    expect(isHidden()).toBe(true);
  });

  it("hides again when the cursor leaves the window", () => {
    scroll(500);
    movePointer(10);
    fireEvent(document.documentElement, new Event("pointerleave"));
    expect(isHidden()).toBe(true);
  });

  it("ignores a finger near the top", () => {
    scroll(500);
    movePointer(10, "touch");
    expect(isHidden()).toBe(true);
  });

  it("stays while the keyboard is in it, but not after a mouse click", () => {
    const link = screen.getByRole("link", { name: "Work", hidden: true });
    const focusVisible = vi.spyOn(link, "matches");
    scroll(500);

    focusVisible.mockReturnValue(false);
    fireEvent.focusIn(link);
    expect(isHidden()).toBe(true);

    focusVisible.mockReturnValue(true);
    fireEvent.focusIn(link);
    expect(isHidden()).toBe(false);
    fireEvent.focusOut(link);
    expect(isHidden()).toBe(true);
  });
});

describe("useAutoHideNav clean-up", () => {
  it("stops reacting once it is gone", () => {
    const { unmount } = render(<Nav />);
    const element = wrapper();
    scroll(500);
    expect(element.dataset.hidden).toBe("true");
    unmount();
    scroll(600);
    expect(element.dataset.hidden).toBeUndefined();
  });

  it("does nothing without a bar", () => {
    render(<Nav empty />);
    scroll(500);
    expect(wrapper().dataset.hidden).toBeUndefined();
  });
});
