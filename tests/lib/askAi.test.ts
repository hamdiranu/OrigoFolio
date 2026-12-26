import { beforeEach, describe, expect, it, vi } from "vitest";

import { AskAiError, MAX_MESSAGES, askAi, type ChatMessage } from "@/lib/askAi";

const question: ChatMessage = { role: "user", content: "Hi" };
const fetchMock = vi.fn<typeof fetch>();
const signal = new AbortController().signal;

const textResponse = (chunks: (string | Uint8Array)[], init?: ResponseInit) =>
  new Response(
    new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        for (const chunk of chunks) {
          controller.enqueue(
            typeof chunk === "string" ? encoder.encode(chunk) : chunk
          );
        }
        controller.close();
      },
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" }, ...init }
  );

const sentMessages = () =>
  JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).messages;

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("askAi", () => {
  it("posts the conversation as JSON", async () => {
    fetchMock.mockResolvedValue(textResponse(["Hello"]));
    await askAi([question], vi.fn(), signal);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/ask");
    expect(options).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
    });
    expect(sentMessages()).toEqual([question]);
  });

  it("hands over the answer piece by piece", async () => {
    fetchMock.mockResolvedValue(textResponse(["Hello ", "there"]));
    const onText = vi.fn();
    await askAi([question], onText, signal);
    expect(onText.mock.calls).toEqual([["Hello "], ["there"]]);
  });

  it("keeps a character whole when it is split between two pieces", async () => {
    const bytes = new TextEncoder().encode("é");
    fetchMock.mockResolvedValue(
      textResponse([bytes.slice(0, 1), bytes.slice(1)])
    );
    const onText = vi.fn();
    await askAi([question], onText, signal);
    expect(onText.mock.calls).toEqual([["é"]]);
  });

  it("sends only the latest turns, starting from a question", async () => {
    fetchMock.mockResolvedValue(textResponse(["ok"]));
    const long = Array.from({ length: MAX_MESSAGES + 3 }, (_, i) => ({
      role: i % 2 ? "assistant" : "user",
      content: `${i}`,
    })) as ChatMessage[];
    await askAi(long, vi.fn(), signal);

    const sent = sentMessages();
    expect(sent.length).toBeLessThanOrEqual(MAX_MESSAGES);
    expect(sent[0].role).toBe("user");
    expect(sent.at(-1)).toEqual(long.at(-1));
  });

  it("says to wait when there were too many questions", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 429 }));
    const error = await askAi([question], vi.fn(), signal).catch((e) => e);
    expect(error).toBeInstanceOf(AskAiError);
    expect(error).toMatchObject({ busy: true, message: "Too many questions" });
  });

  it.each([
    ["the server failed", () => new Response(null, { status: 503 })],
    ["the answer was empty", () => textResponse([])],
    [
      "the host sent the page instead of an answer",
      () =>
        new Response("<html></html>", {
          headers: { "Content-Type": "text/html" },
        }),
    ],
    [
      "the type is missing",
      () => {
        const response = textResponse(["Hello"]);
        response.headers.delete("content-type");
        return response;
      },
    ],
  ])("fails when %s", async (_, respond) => {
    fetchMock.mockResolvedValue(respond());
    const error = await askAi([question], vi.fn(), signal).catch((e) => e);
    expect(error).toBeInstanceOf(AskAiError);
    expect(error).toMatchObject({ busy: false, message: "No answer" });
  });
});
