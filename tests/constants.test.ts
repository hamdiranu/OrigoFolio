import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import * as content from "@/constants";

/** Every "/images/…" path anywhere in the site's content. */
function filesIn(value: unknown): string[] {
  if (typeof value === "string") {
    return /^\/images\//.test(value) ? [value] : [];
  }
  if (value && typeof value === "object") {
    if ("base" in value) {
      return [`${value.base}-960.webp`, `${value.base}-1600.webp`];
    }
    return Object.values(value).flatMap(filesIn);
  }
  return [];
}

/** Every web address anywhere in the site's content. */
function linksIn(value: unknown): string[] {
  if (typeof value === "string") return /^https?:/.test(value) ? [value] : [];
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(linksIn);
  }
  return [];
}

describe("site content", () => {
  it("names each tool once", () => {
    const names = content.tools.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("only names pictures that exist", () => {
    const files = filesIn({ ...content });
    expect(files.length).toBeGreaterThan(10);
    expect(files.filter((file) => !existsSync(`public${file}`))).toEqual([]);
  });

  it("only uses secure, valid links", () => {
    for (const link of linksIn({ ...content })) {
      expect(new URL(link).protocol).toBe("https:");
    }
  });

  it("has a menu entry for each section it links to", () => {
    expect(content.navLinks.map(({ link }) => link)).toEqual([
      "#work",
      "#experience",
      "#skills",
      "#education",
    ]);
  });
});
