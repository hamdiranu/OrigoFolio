import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AskAi from "@/components/AskAi";
import { aiQuestions } from "@/constants";
import { AskAiError, askAi } from "@/lib/askAi";

vi.mock("@/lib/askAi", async (original) => ({
  ...(await original<typeof import("@/lib/askAi")>()),
  askAi: vi.fn(),
}));

interface Request {
  messages: { role: string; content: string }[];
  signal: AbortSignal;
  write: (piece: string) => void;
  finish: () => Promise<void>;
  fail: (error: unknown) => Promise<void>;
}

let requests: Request[];
const latest = () => requests[requests.length - 1];

beforeEach(() => {
  requests = [];
  vi.mocked(askAi).mockImplementation(
    (messages, onText, signal) =>
      new Promise<void>((resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
        requests.push({
          messages,
          signal,
          write: (piece) => act(() => onText(piece)),
          finish: () => act(async () => resolve()),
          fail: (error) => act(async () => reject(error)),
        });
      })
  );
});

const log = () => screen.getByRole("log");
const input = () => screen.getByRole("textbox", { name: "Your question" });
const button = (name: string) => screen.getByRole("button", { name });

describe("asking", () => {
  it("offers questions to start with, and sends the one picked", async () => {
    render(<AskAi />);
    for (const question of aiQuestions) expect(button(question)).toBeVisible();

    await userEvent.click(button(aiQuestions[0]));
    expect(latest().messages).toEqual([
      { role: "user", content: aiQuestions[0] },
    ]);
    expect(within(log()).getByText(aiQuestions[0])).toBeVisible();
    expect(log()).toHaveTextContent("Thinking…");
    expect(log()).toHaveAttribute("aria-busy", "true");
    expect(input()).toHaveFocus();
    expect(screen.queryByRole("button", { name: aiQuestions[1] })).toBeNull();
  });

  it("shows the answer as it is written", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    latest().write("Hamdi ");
    expect(log()).toHaveTextContent("AI: Hamdi");
    expect(log()).not.toHaveTextContent("Thinking…");
    latest().write("builds web apps.");
    await latest().finish();
    expect(log()).toHaveTextContent("AI: Hamdi builds web apps.");
    expect(button("Send")).toBeVisible();
  });

  it("sends the whole conversation with a follow-up", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "First{Enter}");
    latest().write("Answer");
    await latest().finish();
    await userEvent.type(input(), "Second");
    await userEvent.click(button("Send"));
    expect(latest().messages).toEqual([
      { role: "user", content: "First" },
      { role: "assistant", content: "Answer" },
      { role: "user", content: "Second" },
    ]);
    expect(input()).toHaveValue("");
  });

  it("doesn't send blanks, or a second question mid-answer", async () => {
    render(<AskAi />);
    expect(button("Send")).toBeDisabled();
    await userEvent.type(input(), "   {Enter}");
    expect(requests).toHaveLength(0);
    await userEvent.clear(input());

    await userEvent.type(input(), "One{Enter}");
    await userEvent.type(input(), "Two{Enter}");
    expect(requests).toHaveLength(1);
    expect(input()).toHaveValue("Two");
  });

  it("leaves Enter alone for new lines and for picking a word", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "One{Shift>}{Enter}{/Shift}Two");
    expect(input()).toHaveValue("One\nTwo");
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    expect(requests).toHaveLength(0);
  });

  it("turns web addresses into links, without the full stop", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Links?{Enter}");
    latest().write("See https://bird-garage.netlify.app. Then ask.");
    const link = within(log()).getByRole("link");
    expect(link).toHaveAttribute("href", "https://bird-garage.netlify.app");
    expect(link).toHaveAttribute("target", "_blank");
    expect(log()).toHaveTextContent("netlify.app. Then ask.");
  });
});

describe("stopping and failing", () => {
  it("stops an answer and keeps what was written, without an error", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    latest().write("Partial");
    await userEvent.click(button("Stop"));
    expect(latest().signal.aborted).toBe(true);
    expect(await screen.findByRole("button", { name: "Send" })).toBeVisible();
    expect(log()).toHaveTextContent("Partial");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("explains a failure and asks the same thing again", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    latest().write("Half an ans");
    await latest().fail(new Error("connection lost"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The AI can’t answer right now"
    );

    await userEvent.click(button("Try again"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(log()).not.toHaveTextContent("Half an ans");
    expect(latest().messages).toEqual([{ role: "user", content: "Hi" }]);
  });

  it("can retry when nothing had arrived yet", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    await latest().fail(new AskAiError(false));
    await userEvent.click(button("Try again"));
    expect(latest().messages).toEqual([{ role: "user", content: "Hi" }]);
  });

  it("says to wait after too many questions", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    await latest().fail(new AskAiError(true));
    expect(screen.getByRole("alert")).toHaveTextContent("Wait a minute");
  });

  it("stops the answer when the visitor leaves", async () => {
    const { unmount } = render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    unmount();
    expect(latest().signal.aborted).toBe(true);
  });
});

describe("scrolling", () => {
  const measure = (scrollTop: number) => {
    Object.defineProperties(log(), {
      scrollHeight: { value: 1000, configurable: true },
      clientHeight: { value: 200, configurable: true },
    });
    log().scrollTop = scrollTop;
  };

  it("follows the answer when the reader is at the end", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    measure(790);
    latest().write("More");
    expect(log().scrollTop).toBe(1000);
  });

  it("stays put when the reader has scrolled up", async () => {
    render(<AskAi />);
    await userEvent.type(input(), "Hi{Enter}");
    measure(100);
    latest().write("More");
    expect(log().scrollTop).toBe(100);
  });
});
