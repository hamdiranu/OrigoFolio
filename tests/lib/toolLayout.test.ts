import { describe, expect, it } from "vitest";

import { besideRing, roundedSquare, splitLoops } from "@/lib/toolLayout";

describe("besideRing", () => {
  const spots = Array.from({ length: 16 }, (_, i) => besideRing(i, 16));

  it("goes down the right-hand side, then back up the left", () => {
    const right = spots.slice(0, 8);
    const left = spots.slice(8);
    expect(right.every(({ x }) => x > 70)).toBe(true);
    expect(left.every(({ x }) => x < 30)).toBe(true);
    const heights = (side: typeof spots) => side.map(({ y }) => y);
    expect(heights(right)).toEqual([...heights(right)].sort((a, b) => a - b));
    expect(heights(left)).toEqual([...heights(left)].sort((a, b) => b - a));
  });

  it("keeps clear of the ring and of the edges", () => {
    for (const { x, y } of spots) {
      expect(Math.abs(x - 50)).toBeGreaterThan(25);
      expect(x).toBeGreaterThan(8);
      expect(x).toBeLessThan(92);
      expect(y).toBeGreaterThan(5);
      expect(y).toBeLessThan(95);
    }
  });

  it("steps every other logo sideways", () => {
    const [first, second, third] = spots;
    expect(second.x).toBeGreaterThan(first.x + 8);
    expect(second.x).toBeGreaterThan(third.x + 8);
  });

  it("copes with an odd number, and with one on a side", () => {
    expect(besideRing(2, 5).x).toBeGreaterThan(70);
    expect(besideRing(3, 5).x).toBeLessThan(30);
    expect(besideRing(0, 2).y).toBe(50);
    expect(besideRing(1, 2).y).toBe(50);
  });
});

it("splitLoops puts ten of sixteen on the longer loop, in order", () => {
  const items = Array.from({ length: 16 }, (_, i) => i);
  const [outer, inner] = splitLoops(items);
  expect(outer).toHaveLength(10);
  expect([...outer, ...inner]).toEqual(items);
});

it("roundedSquare draws one closed clockwise line", () => {
  expect(roundedSquare(10, 100, 20)).toBe(
    "M30 10H90A20 20 0 0 1 110 30V90A20 20 0 0 1 90 110H30A20 20 0 0 1 10 90V30A20 20 0 0 1 30 10Z"
  );
});
