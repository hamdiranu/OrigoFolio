import { act, render, renderHook, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { useInViewport } from "@/hooks/useInViewport";
import {
  FakeIntersectionObserver,
  intersect,
  isObserved,
} from "../helpers/browser";

const Box = () => {
  const { ref, isVisible, hasBeenVisible } =
    useInViewport<HTMLDivElement>("10px");
  return (
    <div ref={ref} data-testid="box">
      {`now ${isVisible}, ever ${hasBeenVisible}`}
    </div>
  );
};

it("reports whether the element is, and ever was, in view", () => {
  const { unmount } = render(<Box />);
  const box = screen.getByTestId("box");
  expect(box).toHaveTextContent("now false, ever false");
  act(() => intersect(box, true));
  expect(box).toHaveTextContent("now true, ever true");
  act(() => intersect(box, false));
  expect(box).toHaveTextContent("now false, ever true");
  unmount();
  expect(isObserved(box)).toBe(false);
});

it("counts the given margin around the window as in view", () => {
  render(<Box />);
  const [observer] = FakeIntersectionObserver.active;
  expect(observer.options).toEqual({ rootMargin: "10px" });
});

it("waits quietly when nothing is attached", () => {
  const { result } = renderHook(() => useInViewport("10px"));
  expect(result.current.isVisible).toBe(false);
  expect(FakeIntersectionObserver.active.size).toBe(0);
});
