import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Button from "@/components/Button";
import GlowCard from "@/components/GlowCard";
import LiveDemoButton from "@/components/LiveDemoButton";
import NavBar from "@/components/NavBar";
import TitleHeader from "@/components/TitleHeader";
import { navLinks } from "@/constants";
import { placeAt } from "../helpers/browser";

vi.mock("@designcodeio/threeui/components/SpinningBorderButton", () => ({
  SpinningBorderButton: () => <iframe title="button" />,
}));

describe("Button", () => {
  it("is a link with the given text and classes", () => {
    render(<Button text="See My Work" href="#work" className="w-60" />);
    const link = screen.getByRole("link", { name: "See My Work" });
    expect(link).toHaveAttribute("href", "#work");
    expect(link).toHaveClass("w-60", "cta-wrapper");
  });

  it("works without extra classes", () => {
    render(<Button text="Go" href="#work" />);
    expect(screen.getByRole("link").className.trim()).toBe("cta-wrapper");
  });
});

describe("TitleHeader", () => {
  it("shows the title as a heading, with the line above it", () => {
    render(<TitleHeader title="Projects" sub="What I built" />);
    expect(screen.getByRole("heading")).toHaveTextContent("Projects");
    expect(screen.getByText("What I built")).toBeInTheDocument();
  });
});

describe("GlowCard", () => {
  // the glow starts 60 degrees after the direction of the cursor
  it.each([
    ["right", 200, 50, 60],
    ["below", 100, 100, 150],
    ["left", 0, 50, 240],
    ["above", 100, 0, 330],
  ])("turns the glow towards a cursor to the %s", (_, clientX, clientY, start) => {
    render(<GlowCard index={2}>content</GlowCard>);
    const card = screen.getByText("content");
    placeAt(card, { width: 200, height: 100 });
    fireEvent.mouseMove(card, { clientX, clientY });
    expect(Number(card.style.getPropertyValue("--start"))).toBeCloseTo(start);
  });
});

describe("LiveDemoButton", () => {
  it("is a real link that opens in a new tab", () => {
    render(<LiveDemoButton href="https://demo.test" label="View the demo" />);
    const link = screen.getByRole("link", { name: "View the demo" });
    expect(link).toHaveAttribute("href", "https://demo.test");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer noopener");
  });

  it("runs the border effect on hover and on keyboard focus", () => {
    render(<LiveDemoButton href="https://demo.test" label="View the demo" />);
    const link = screen.getByRole("link");
    const frame = screen.getByTitle<HTMLIFrameElement>("button").contentWindow!;
    const post = vi.spyOn(frame, "postMessage").mockImplementation(() => {});
    const lastHover = () =>
      (post.mock.lastCall?.[0] as { threeuiRuntime: { hover: number } })
        .threeuiRuntime.hover;

    fireEvent.mouseEnter(link);
    expect(lastHover()).toBe(1);
    fireEvent.mouseLeave(link);
    expect(lastHover()).toBe(0);
    fireEvent.focus(link);
    expect(lastHover()).toBe(1);
    fireEvent.blur(link);
    expect(lastHover()).toBe(0);
  });
});

describe("NavBar", () => {
  it("links to every section, the top and the contact form", () => {
    render(<NavBar />);
    for (const { name, link } of navLinks) {
      const item = screen.getByRole("link", { name });
      expect(item).toHaveAttribute("href", link);
      expect(item.querySelector("svg")).not.toBeEmptyDOMElement();
    }
    expect(screen.getByRole("link", { name: "Hamdi Ranuharja" })).toHaveAttribute(
      "href",
      "#hero"
    );
    expect(screen.getByRole("link", { name: "Contact me" })).toHaveAttribute(
      "href",
      "#contact"
    );
  });
});
