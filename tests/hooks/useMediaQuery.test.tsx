import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { fakeMatchMedia, setMedia } from "../helpers/browser";

const WIDE = "(min-width: 1024px)";

it("follows the query as the window changes", () => {
  const { result } = renderHook(() => useMediaQuery(WIDE));
  expect(result.current).toBe(false);
  act(() => setMedia(WIDE, true));
  expect(result.current).toBe(true);
  act(() => setMedia(WIDE, false));
  expect(result.current).toBe(false);
});

it("stops listening once it is gone", () => {
  const remove = vi.spyOn(fakeMatchMedia(WIDE), "removeEventListener");
  const { unmount } = renderHook(() => useMediaQuery(WIDE));
  expect(remove).not.toHaveBeenCalled();
  unmount();
  expect(remove).toHaveBeenCalledOnce();
});
