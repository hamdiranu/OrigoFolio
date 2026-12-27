/** Where each logo goes in the skills section (src/sections/TechStack.tsx). */

/**
 * Wide screens: the logos sit in two loose columns either side of the ring, in
 * the order its pins light up. That is clockwise, so down the right-hand side
 * and back up the left. Returns percentages of the stage, for the logo's centre.
 */
export function besideRing(index: number, total: number) {
  const perSide = Math.ceil(total / 2);
  const isRight = index < perSide;
  const row = isRight ? index : total - 1 - index;
  const rows = isRight ? perSide : total - perSide;
  // every other row steps sideways, and not always by the same amount, so the
  // columns read as scattered rather than as a table
  const sideways = (row % 2) * 12.5 + [0, 0, 3, 1.5][row % 4];
  return {
    x: (isRight ? 77 : 9.5) + sideways,
    y: rows > 1 ? 7 + (row / (rows - 1)) * 84 : 50,
  };
}

/**
 * Phones: two loops, one inside the other, with the logos spread evenly around
 * each. The outer one is longer, so it takes five logos in every eight.
 */
export function splitLoops<T>(items: T[]): [outer: T[], inner: T[]] {
  const outer = Math.round(items.length * 0.625);
  return [items.slice(0, outer), items.slice(outer)];
}

/** A square with rounded corners as an SVG path, drawn clockwise. */
export function roundedSquare(inset: number, size: number, radius: number) {
  const near = inset;
  const far = inset + size;
  const arc = `A${radius} ${radius} 0 0 1`;
  return [
    `M${near + radius} ${near}`,
    `H${far - radius}`,
    `${arc} ${far} ${near + radius}`,
    `V${far - radius}`,
    `${arc} ${far - radius} ${far}`,
    `H${near + radius}`,
    `${arc} ${near} ${far - radius}`,
    `V${near + radius}`,
    `${arc} ${near + radius} ${near}`,
    "Z",
  ].join("");
}
