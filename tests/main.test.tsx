import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/App", () => ({ default: () => <p>the app</p> }));
vi.mock("@/index.css", () => ({}));
vi.mock("@designcodeio/threeui/style.css", () => ({}));

beforeEach(() => vi.resetModules());
afterEach(() => document.body.replaceChildren());

it("puts the app in the page", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  await act(async () => void (await import("@/main")));
  expect(screen.getByText("the app")).toBeInTheDocument();
});

it("says what is wrong when the page has no place for it", async () => {
  await expect(import("@/main")).rejects.toThrow("Root element not found");
});
