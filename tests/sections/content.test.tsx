import { act, render, screen, within } from "@testing-library/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  abilities,
  contactDetails,
  educationCards,
  expCards,
  navLinks,
  projects,
  socialLinks,
  techMarquee,
  tools,
  words,
} from "@/constants";
import Education from "@/sections/Education";
import Experience from "@/sections/Experience";
import FeatureCards from "@/sections/FeatureCards";
import Footer from "@/sections/Footer";
import Hero from "@/sections/Hero";
import LogoShowcase from "@/sections/LogoShowcase";
import ShowcaseSection from "@/sections/ShowcaseSection";
import TechStack from "@/sections/TechStack";
import { setMedia } from "../helpers/browser";

afterEach(() => {
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  vi.doUnmock("@/constants");
});

describe("Hero", () => {
  it("introduces Hamdi and links to the work", () => {
    render(<Hero />);
    expect(screen.getByText("Front-End Engineer")).toBeInTheDocument();
    expect(screen.getAllByText(words[0].text).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "See My Work" })).toHaveAttribute(
      "href",
      "#work"
    );
  });
});

describe("ShowcaseSection", () => {
  it("shows every project with a picture and a live demo", () => {
    render(<ShowcaseSection />);
    expect(
      screen.getByRole("heading", { name: "Project Portfolio" })
    ).toBeInTheDocument();
    for (const { name, title, image, liveUrl } of projects) {
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(screen.getByAltText(image.alt)).toHaveAttribute(
        "src",
        `${image.base}-1600.webp`
      );
      expect(
        screen.getByRole("link", { name: `View the ${name} live demo` })
      ).toHaveAttribute("href", liveUrl);
    }
  });

  it("leaves the demo link out for a project that has none", async () => {
    const offline = projects.map((project) => ({
      ...project,
      liveUrl: undefined,
    }));
    vi.resetModules();
    vi.doMock("@/constants", () => ({ projects: offline }));
    const { default: Showcase } = await import("@/sections/ShowcaseSection");
    render(<Showcase />);
    expect(screen.getAllByRole("img")).toHaveLength(projects.length);
    // not by role: a link without an address doesn't count as one
    expect(document.querySelector("a")).toBeNull();
  });
});

describe("Experience", () => {
  it("lists every job and what it involved", () => {
    render(<Experience />);
    for (const { company, title, date, responsibilities } of expCards) {
      const card = screen
        .getByRole("heading", { name: company })
        .closest<HTMLElement>(".exp-card-wrapper")!;
      expect(card).toHaveTextContent(title);
      expect(card).toHaveTextContent(date);
      expect(within(card).getAllByRole("listitem")).toHaveLength(
        responsibilities.length
      );
    }
  });

  it("draws the timeline as the visitor scrolls", () => {
    render(<Experience />);
    const to = vi.spyOn(gsap, "to");
    const timeline = ScrollTrigger.getAll().find(({ vars }) => vars.onUpdate)!;
    act(() => timeline.vars.onUpdate!({ progress: 0.4 } as ScrollTrigger));
    expect(to).toHaveBeenCalledWith(
      ".gradient-line",
      expect.objectContaining({ scaleY: 0.4 })
    );
  });
});

describe("TechStack", () => {
  it("shows every skill in orbit on a phone", () => {
    render(<TechStack />);
    expect(
      screen.getByRole("heading", { name: /My stack.*build and ship with/ })
    ).toBeInTheDocument();
    for (const { name } of tools) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("shows them either side of the ring on a wide screen", () => {
    setMedia("(min-width: 1024px)", true);
    render(<TechStack />);
    expect(screen.queryByRole("button")).toBeNull();
    for (const { name } of tools) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });
});

describe("the simpler sections", () => {
  it("Education lists each school", () => {
    render(<Education />);
    for (const { institution, qualification } of educationCards) {
      expect(screen.getByText(institution)).toBeInTheDocument();
      expect(screen.getByText(qualification)).toBeInTheDocument();
      expect(screen.getByAltText(`${institution} logo`)).toBeInTheDocument();
    }
  });

  it("Education gives a logo with no height of its own the usual one", async () => {
    const [, school] = educationCards; // its own height is h-28
    vi.resetModules();
    vi.doMock("@/constants", () => ({
      educationCards: [{ ...school, logoHeightClass: undefined }],
    }));
    const { default: Schools } = await import("@/sections/Education");
    render(<Schools />);
    expect(screen.getByAltText(`${school.institution} logo`)).toHaveClass("h-10");
  });

  it("FeatureCards shows each strength", () => {
    render(<FeatureCards />);
    for (const { title, desc } of abilities) {
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(screen.getByText(desc)).toBeInTheDocument();
    }
  });

  it("LogoShowcase repeats the list so the loop has no gap", () => {
    render(<LogoShowcase />);
    for (const label of techMarquee) {
      expect(screen.getAllByText(label)).toHaveLength(2);
    }
  });
});

describe("Footer", () => {
  it("links to the email, live projects, page sections and profiles", () => {
    render(<Footer />);
    const href = (name: string) =>
      screen.getByRole("link", { name }).getAttribute("href");
    expect(href(contactDetails.email)).toBe(`mailto:${contactDetails.email}`);
    expect(href("Email")).toBe(`mailto:${contactDetails.email}`);
    expect(href("Phone")).toBe(`tel:${contactDetails.phone}`);
    expect(href("Back to top ↑")).toBe("#hero");
    for (const { name, liveUrl } of projects) expect(href(name)).toBe(liveUrl);
    for (const { name, link } of navLinks) expect(href(name)).toBe(link);
    for (const { name, url } of socialLinks) expect(href(name)).toBe(url);
  });

  it("opens other sites in a new tab, and this one in place", () => {
    render(<Footer />);
    for (const link of screen.getAllByRole("link")) {
      const elsewhere = link.getAttribute("href")?.startsWith("http");
      expect(link.getAttribute("target")).toBe(elsewhere ? "_blank" : null);
    }
  });

  it("leaves out a project with no live site", async () => {
    const [first, second] = projects;
    const constants = await import("@/constants");
    vi.resetModules();
    vi.doMock("@/constants", () => ({
      ...constants,
      projects: [first, { ...second, liveUrl: undefined }],
    }));
    const { default: Foot } = await import("@/sections/Footer");
    render(<Foot />);
    expect(screen.getByRole("link", { name: first.name })).toBeInTheDocument();
    expect(screen.queryByText(second.name)).toBeNull();
  });

  it("tells the time in Jakarta, and keeps up with it", () => {
    vi.useFakeTimers({ now: new Date("2031-05-01T09:56:30Z") });
    render(<Footer />);
    const place = screen.getByText(/local time/);
    expect(place).toHaveTextContent("Jakarta, Indonesia · 04:56 pm local time");
    act(() => void vi.advanceTimersByTime(29_999));
    expect(place).toHaveTextContent("04:56 pm");
    act(() => void vi.advanceTimersByTime(1));
    expect(place).toHaveTextContent("04:57 pm");
    act(() => void vi.advanceTimersByTime(60_000));
    expect(place).toHaveTextContent("04:58 pm");
  });

  it("spells the name out for the eye only, and has this year", () => {
    vi.useFakeTimers({ now: new Date("2031-05-01") });
    const { container } = render(<Footer />);
    const letters = container.querySelector(".footer__name");
    expect(letters).toHaveTextContent("HamdiRanuharja");
    expect(letters).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText(/© 2031 Hamdi Ranuharja/)).toBeInTheDocument();
  });
});
