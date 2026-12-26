import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FakeIntersectionObserver, intersect } from "../helpers/browser";

const Real = () => <section>real section</section>;

let LazySection: typeof import("@/components/LazySection").default;
let sections: typeof import("@/lib/sections");

beforeEach(async () => {
  vi.resetModules();
  LazySection = (await import("@/components/LazySection")).default;
  sections = await import("@/lib/sections");
});

const renderLazy = (load = vi.fn(async () => ({ default: Real }))) => {
  const view = render(
    <LazySection
      load={load}
      order={0}
      anchor="work"
      placeholderClassName="min-h-[400px]"
    />
  );
  return { ...view, load, placeholder: document.getElementById("work") };
};

describe("LazySection", () => {
  it("holds the section's place without loading it", () => {
    const { load, placeholder } = renderLazy();
    expect(placeholder).toHaveClass("min-h-[400px]");
    expect(placeholder).toHaveAttribute("aria-hidden", "true");
    act(() => intersect(placeholder!, false));
    expect(load).not.toHaveBeenCalled();
  });

  it("loads the section when the visitor gets near", async () => {
    const { load, placeholder } = renderLazy();
    act(() => intersect(placeholder!));
    expect(await screen.findByText("real section")).toBeVisible();
    expect(load).toHaveBeenCalledOnce();
    expect(document.getElementById("work")).toBeNull();
    expect(FakeIntersectionObserver.active.size).toBe(0);
  });

  it("shows a section that was fetched earlier without a gap", async () => {
    const load = vi.fn(async () => ({ default: Real }));
    await sections.loadSection(load);
    const { placeholder } = renderLazy(load);
    act(() => intersect(placeholder!));
    expect(screen.getByText("real section")).toBeVisible();
  });

  it("mounts when the whole page is asked for", async () => {
    renderLazy();
    act(() => sections.mountAllSections());
    expect(await screen.findByText("real section")).toBeVisible();
  });

  it("loads straight away in a browser that can't watch scrolling", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    renderLazy();
    expect(await screen.findByText("real section")).toBeVisible();
  });

  it("copes with being removed while it is loading", async () => {
    let arrive = () => {};
    const load = vi.fn(
      () =>
        new Promise<{ default: typeof Real }>((resolve) => {
          arrive = () => resolve({ default: Real });
        })
    );
    const { placeholder, unmount } = renderLazy(load);
    act(() => intersect(placeholder!));
    unmount();
    await act(async () => arrive());
    expect(screen.queryByText("real section")).toBeNull();
  });
});
