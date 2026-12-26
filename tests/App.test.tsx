import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@designcodeio/threeui/components/SpinningBorderButton", () => ({
  SpinningBorderButton: () => null,
}));
vi.mock("@designcodeio/threeui/components/TempleNightScene", () => ({
  TempleNightScene: () => null,
}));

// a jump loads every section for real, which takes a while on a busy computer
const patient = { timeout: 15_000 };
vi.setConfig({ testTimeout: 20_000, hookTimeout: 20_000 });

let App: typeof import("@/App").default;
let sections: typeof import("@/lib/sections");
const scrollIntoView = vi.mocked(Element.prototype.scrollIntoView);

// fresh each time: once the page has been mounted in full, it stays that way
beforeEach(async () => {
  vi.resetModules();
  scrollIntoView.mockClear();
  App = (await import("@/App")).default;
  sections = await import("@/lib/sections");
});

const scrolledTo = () =>
  scrollIntoView.mock.contexts.map((element) => (element as Element).id);
const menuLink = (name: string) => screen.getByRole("link", { name });

describe("App", () => {
  it("shows the hero first and leaves the rest as placeholders", () => {
    render(<App />);
    expect(screen.getByText("Front-End Engineer")).toBeInTheDocument();
    for (const id of ["work", "experience", "skills", "education", "contact"]) {
      expect(document.getElementById(id)).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("mounts the page, then scrolls to the section that was clicked", async () => {
    render(<App />);
    fireEvent.click(menuLink("Contact me"));
    expect(location.hash).toBe("#contact");
    await waitFor(() => expect(scrolledTo()).toEqual(["contact"]), patient);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(screen.getByLabelText("Your Message")).toBeInTheDocument();
    expect(document.querySelector("[id][aria-hidden='true']")).toBeNull();
  });

  it("goes straight to the section in a shared link", async () => {
    history.replaceState(null, "", "/#education");
    render(<App />);
    await waitFor(() => expect(scrolledTo()).toEqual(["education"]), patient);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    });
  });

  it.each([
    ["a new-tab click", "#work", { ctrlKey: true }],
    ["a Mac new-tab click", "#work", { metaKey: true }],
    ["a new-window click", "#work", { shiftKey: true }],
    ["a download click", "#work", { altKey: true }],
    ["a middle click", "#work", { button: 1 }],
    ["an empty anchor", "#", {}],
    ["a link to another site", "https://example.com", {}],
  ])("leaves %s to the browser", (_, href, init) => {
    render(<App />);
    const link = document.createElement("a");
    link.setAttribute("href", href);
    document.body.append(link);
    const push = vi.spyOn(history, "pushState");
    // stands in for the browser, which jsdom can't be: it has no pages to go to
    const browser = vi.fn((event: Event) => event.preventDefault());
    window.addEventListener("click", browser, { once: true });
    fireEvent.click(link, init);
    expect(push).not.toHaveBeenCalled();
    window.removeEventListener("click", browser);
    link.remove();
  });

  it("leaves a click that something else already handled", () => {
    render(<App />);
    const push = vi.spyOn(history, "pushState");
    const link = menuLink("Contact me");
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(push).not.toHaveBeenCalled();
  });

  it("fetches the sections ahead of time without showing them", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const load = vi.spyOn(sections, "loadSection");
    render(<App />);
    act(() => void vi.advanceTimersByTime(2499));
    expect(load).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(load).toHaveBeenCalledTimes(8);
    expect(document.getElementById("contact")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("stops listening once it is gone", () => {
    const { unmount } = render(<App />);
    unmount();
    const push = vi.spyOn(history, "pushState");
    const link = document.createElement("a");
    link.href = "#work";
    document.body.append(link);
    fireEvent.click(link);
    expect(push).not.toHaveBeenCalled();
    link.remove();
  });
});
