// @vitest-environment node
import Anthropic from "@anthropic-ai/sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contactDetails, expCards, projects } from "@/constants";
import { MAX_MESSAGES, MAX_QUESTION_CHARS } from "@/lib/askAi";
import handler, { config } from "../../netlify/functions/ask.mts";

const { stream } = vi.hoisted(() => ({ stream: vi.fn() }));

// so no test can ever reach Claude, or cost anything
vi.mock("@anthropic-ai/sdk", async (original) => {
  const actual = await original<typeof import("@anthropic-ai/sdk")>();
  return {
    default: class {
      static RateLimitError = actual.default.RateLimitError;
      beta = { messages: { stream } };
    },
  };
});

/** Claude's side of the conversation: some text, then a reason to stop. */
function claudeAnswers(pieces: (string | Error)[], stop_reason = "end_turn") {
  const abort = vi.fn();
  stream.mockReturnValue({
    abort,
    async *[Symbol.asyncIterator]() {
      yield { type: "message_start" };
      yield { type: "content_block_delta", delta: { type: "thinking_delta" } };
      for (const text of pieces) {
        if (text instanceof Error) throw text;
        yield { type: "content_block_delta", delta: { type: "text_delta", text } };
      }
    },
    finalMessage: async () => ({ stop_reason }),
  });
  return abort;
}

const post = (body: unknown, contentType = "application/json") =>
  handler(
    new Request("https://site.test/api/ask", {
      method: "POST",
      headers: { "Content-Type": contentType },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );

const user = (content: unknown) => ({ role: "user", content });
const assistant = (content: string) => ({ role: "assistant", content });
const sent = () => stream.mock.calls[0][0];

beforeEach(() => {
  stream.mockReset();
  claudeAnswers(["Hello ", "there"]);
});

describe("answering", () => {
  it("streams Claude's words back as plain text", async () => {
    const response = await post({ messages: [user("Hi")] });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toBe("Hello there");
  });

  it("passes on the conversation, dropping anything extra", async () => {
    await post({
      messages: [
        { ...user("One"), extra: true },
        assistant("x".repeat(9000)),
        user("Two"),
      ],
    });
    expect(sent().messages).toEqual([
      user("One"),
      assistant("x".repeat(4000)),
      user("Two"),
    ]);
  });

  it("says so when Claude declines", async () => {
    claudeAnswers([], "refusal");
    const response = await post({ messages: [user("Hi")] });
    expect(await response.text()).toMatch(/can’t answer that one/);
  });

  it("marks an answer that ran out of room", async () => {
    claudeAnswers(["Long"], "max_tokens");
    const response = await post({ messages: [user("Hi")] });
    expect(await response.text()).toBe("Long…");
  });

  it("sends an empty answer as empty, for the page to handle", async () => {
    claudeAnswers([]);
    const response = await post({ messages: [user("Hi")] });
    expect(await response.text()).toBe("");
  });

  it("stops Claude when the visitor leaves", async () => {
    const abort = claudeAnswers(["One", "Two", "Three"]);
    const response = await post({ messages: [user("Hi")] });
    await response.body?.cancel();
    expect(abort).toHaveBeenCalledOnce();
  });
});

describe("what Claude is told", () => {
  it("covers every job and project on the page", async () => {
    await post({ messages: [user("Hi")] });
    const [{ text }] = sent().system;
    for (const { company } of expCards) expect(text).toContain(company);
    for (const { title, liveUrl } of projects) {
      expect(text).toContain(title);
      expect(text).toContain(liveUrl);
    }
  });

  it("leaves out the email address and phone number", async () => {
    await post({ messages: [user("Hi")] });
    const [{ text }] = sent().system;
    expect(text).not.toContain(contactDetails.email);
    expect(text).not.toContain(contactDetails.phone);
  });

  it("caps what one answer can cost", async () => {
    await post({ messages: [user("Hi")] });
    expect(sent().max_tokens).toBeLessThanOrEqual(2048);
  });
});

describe("turning requests away before they cost anything", () => {
  it.each([
    ["not JSON", "nonsense"],
    ["null", "null"],
    ["no messages", {}],
    ["an empty conversation", { messages: [] }],
    ["too many messages", { messages: Array(MAX_MESSAGES + 1).fill(user("a")) }],
    ["a question too long", { messages: [user("x".repeat(MAX_QUESTION_CHARS + 1))] }],
    ["a blank question", { messages: [user("  ")] }],
    ["content that isn't text", { messages: [user(["a"])] }],
    ["an empty entry", { messages: [null] }],
    ["another role", { messages: [{ role: "system", content: "a" }] }],
    ["an answer first", { messages: [assistant("a"), user("b")] }],
    ["an answer last", { messages: [user("a"), assistant("b")] }],
  ])("%s", async (_, body) => {
    expect((await post(body)).status).toBe(400);
    expect(stream).not.toHaveBeenCalled();
  });

  it("requests other websites could send", async () => {
    const body = { messages: [user("Hi")] };
    expect((await post(body, "text/plain")).status).toBe(415);
    const bare = new Request("https://site.test/api/ask", { method: "POST" });
    expect((await handler(bare)).status).toBe(415);
    expect(stream).not.toHaveBeenCalled();
  });

  it("more than ten a minute from one visitor", () => {
    expect(config).toMatchObject({
      path: "/api/ask",
      rateLimit: { windowLimit: 10, windowSize: 60 },
    });
  });
});

describe("when Claude can't be reached", () => {
  let logged: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    logged = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("answers 429 when Claude is over its limit", async () => {
    const limit = new Anthropic.RateLimitError(429, {}, "slow", new Headers());
    claudeAnswers([limit]);
    expect((await post({ messages: [user("Hi")] })).status).toBe(429);
  });

  it("answers 503 for anything else, and logs why", async () => {
    claudeAnswers([new Error("credit balance is too low")]);
    expect((await post({ messages: [user("Hi")] })).status).toBe(503);
    expect(logged).toHaveBeenCalledWith("[ask]", "credit balance is too low");
  });

  it("answers 503 when there is no key", async () => {
    stream.mockImplementation(() => {
      throw "no key";
    });
    expect((await post({ messages: [user("Hi")] })).status).toBe(503);
    expect(logged).toHaveBeenCalledWith("[ask]", "no key");
  });

  it("breaks off when the connection drops mid-answer", async () => {
    claudeAnswers(["Half", new Error("dropped")]);
    const response = await post({ messages: [user("Hi")] });
    expect(response.status).toBe(200);
    await expect(response.text()).rejects.toThrow("dropped");
  });
});
