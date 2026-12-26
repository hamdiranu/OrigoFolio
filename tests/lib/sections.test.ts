import { beforeEach, describe, expect, it, vi } from "vitest";

const Section = () => null;
let sections: typeof import("@/lib/sections");

beforeEach(async () => {
  vi.resetModules();
  sections = await import("@/lib/sections");
});

describe("loadSection", () => {
  it("fetches each section once, however often it is asked for", async () => {
    const load = vi.fn(async () => ({ default: Section }));
    const [first, second] = await Promise.all([
      sections.loadSection(load),
      sections.loadSection(load),
    ]);
    expect(first).toBe(Section);
    expect(second).toBe(Section);
    expect(await sections.loadSection(load)).toBe(Section);
    expect(load).toHaveBeenCalledOnce();
  });

  it("makes a fetched section available straight away", async () => {
    const load = async () => ({ default: Section });
    expect(sections.getLoadedSection(load)).toBeUndefined();
    await sections.loadSection(load);
    expect(sections.getLoadedSection(load)).toBe(Section);
  });
});

describe("mountAllSections", () => {
  it("tells every listener once", () => {
    const listener = vi.fn();
    const removed = vi.fn();
    sections.onMountAll(listener);
    sections.onMountAll(removed)();
    expect(sections.isMountAll()).toBe(false);

    sections.mountAllSections();
    sections.mountAllSections();
    expect(sections.isMountAll()).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
    expect(removed).not.toHaveBeenCalled();
  });
});

describe("re-measuring scroll animations", () => {
  let refresh: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    // the copy sections.ts itself is using, after the reset above
    const { ScrollTrigger } = await import("gsap/ScrollTrigger");
    vi.useFakeTimers();
    refresh = vi.spyOn(ScrollTrigger, "refresh").mockImplementation(() => {});
  });

  it("isn't needed when sections mount from top to bottom", () => {
    [0, 1, 2].forEach(sections.noteSectionMounted);
    vi.advanceTimersByTime(1000);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("runs once after sections mount above one already there", () => {
    [5, 1, 2].forEach(sections.noteSectionMounted);
    vi.advanceTimersByTime(1000);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("can be called off so it doesn't interrupt a smooth scroll", () => {
    [5, 1].forEach(sections.noteSectionMounted);
    sections.cancelScrollTriggerRefresh();
    vi.advanceTimersByTime(1000);
    expect(refresh).not.toHaveBeenCalled();
  });
});
