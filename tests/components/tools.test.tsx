import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ToolOrbit from "@/components/ToolOrbit";
import ToolRing from "@/components/ToolRing";
import { tools } from "@/constants";
import { intersect } from "../helpers/browser";

describe("ToolRing", () => {
  const show = () => {
    const { container } = render(<ToolRing tools={tools} />);
    return container.firstElementChild as HTMLElement;
  };

  it("has a pin and a labelled logo for every tool", () => {
    const ring = show();
    expect(ring.querySelectorAll(".tool-ring__pin")).toHaveLength(tools.length);
    const items = within(ring).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(
      tools.map(({ name }) => name)
    );
    items.forEach((item, i) =>
      expect(item.querySelector("img")).toHaveAttribute("src", tools[i].icon)
    );
    expect(screen.getByText(/16 tools\./)).toBeInTheDocument();
  });

  it("lights each pin together with its own logo", () => {
    const ring = show();
    const order = (selector: string) =>
      [...ring.querySelectorAll<HTMLElement>(selector)].map((element) =>
        element.style.getPropertyValue("--i")
      );
    const inTurn = tools.map((_, i) => String(i));
    expect(order(".tool-ring__pin")).toEqual(inTurn);
    expect(order(".tool-ring__tool")).toEqual(inTurn);
  });

  it("starts when scrolled to, stays lit, and only turns while in view", () => {
    const ring = show();
    expect(ring.dataset).toMatchObject({ live: "false", resting: "true" });
    act(() => intersect(ring));
    expect(ring.dataset).toMatchObject({ live: "true", resting: "false" });
    act(() => intersect(ring, false));
    expect(ring.dataset).toMatchObject({ live: "true", resting: "true" });
  });
});

describe("ToolOrbit", () => {
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const picked = () => screen.getByRole("button", { pressed: true });
  const show = () => {
    const { container } = render(<ToolOrbit tools={tools} />);
    return container.firstElementChild as HTMLElement;
  };

  beforeEach(() => void vi.useFakeTimers());

  it("puts every tool on one of the two loops", () => {
    show();
    const [outer, inner] = screen.getAllByRole("list");
    expect(within(outer).getAllByRole("button")).toHaveLength(10);
    expect(within(inner).getAllByRole("button")).toHaveLength(6);
    for (const { name } of tools) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("spreads the logos evenly round each loop", () => {
    show();
    const [, inner] = screen.getAllByRole("list");
    const places = [...inner.children].map((stop) =>
      Number((stop as HTMLElement).style.getPropertyValue("--at"))
    );
    places.forEach((place, i) => expect(place).toBeCloseTo(i / 6));
  });

  it("steps through the tools while in view, and starts over at the end", () => {
    const orbit = show();
    wait(10_000);
    expect(picked()).toHaveAccessibleName(tools[0].name);

    act(() => intersect(orbit));
    wait(2600);
    expect(picked()).toHaveAccessibleName(tools[1].name);
    expect(screen.getByText(tools[1].note)).toBeInTheDocument();
    expect(screen.getByText(tools[1].kind)).toBeInTheDocument();

    act(() => intersect(orbit, false));
    wait(10_000);
    expect(picked()).toHaveAccessibleName(tools[1].name);

    act(() => intersect(orbit));
    wait(2600 * (tools.length - 1));
    expect(picked()).toHaveAccessibleName(tools[0].name);
  });

  it("stays on a tool someone taps", () => {
    const orbit = show();
    act(() => intersect(orbit));
    const { name, note } = tools[12];
    fireEvent.click(screen.getByRole("button", { name }));
    expect(screen.getByText(note)).toBeInTheDocument();
    wait(30_000);
    expect(picked()).toHaveAccessibleName(name);
  });
});
