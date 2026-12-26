/**
 * POST /api/ask: answers a visitor's question about Hamdi for the chat box in
 * the contact section (src/components/AskAi.tsx), and streams the answer back
 * as plain text.
 *
 * It runs on the server because the API key must never reach the browser. Set
 * ANTHROPIC_API_KEY in Netlify's environment variables, and in .env.local for
 * `npm run dev`, where vite.config.ts runs this same file.
 */
import Anthropic from "@anthropic-ai/sdk";

import {
  abilities,
  contactDetails,
  educationCards,
  expCards,
  projects,
  techMarquee,
} from "../../src/constants/index.ts";
import {
  MAX_MESSAGES,
  MAX_QUESTION_CHARS,
  type ChatMessage,
} from "../../src/lib/askAi.ts";

const MODEL = "claude-opus-5-6";

// Thinking counts towards this too. It is mostly a ceiling on what one answer
// can cost; the prompt is what keeps answers short.
const MAX_TOKENS = 2048;

const MAX_ANSWER_CHARS = 4000;

// Taken from the data the page shows, so an edit there reaches the chat too.
// The email address and phone number are left out: they are already on the page.
const systemPrompt = `You answer questions in the chat box on Hamdi Ranuharja’s portfolio site. Hamdi is a front-end engineer in Jakarta, Indonesia. Visitors are mostly recruiters, hiring managers and engineers deciding whether to get in touch.

How to answer:
- Use only the facts below. When they don’t cover something, such as salary, availability or personal matters, say so and suggest asking Hamdi with the message form on this page.
- When someone asks about fit or pastes a job description, compare it with the facts honestly, gaps included.
- Two or three sentences is usually enough. Go longer only when the question needs it.
- Write plain text. The chat box shows markdown as raw symbols. Give links as full URLs.
- Reply in the language the visitor writes in.
- You are an AI assistant, not Hamdi. Refer to Hamdi by name, not as “he” or “she”.
- Don’t agree to anything on Hamdi’s behalf, such as interviews, rates or start dates.
- For requests unrelated to Hamdi’s work, say in one sentence that this chat only covers that.

Experience:
${expCards
  .map(
    ({ title, company, date, review, responsibilities }) =>
      `- ${title}, ${company} (${date}). ${review} ${responsibilities.join(" ")}`
  )
  .join("\n")}

Projects:
${projects
  .map(
    ({ title, description, stack, liveUrl }) =>
      `- ${title} (${stack}). ${description}${liveUrl ? ` Live at ${liveUrl}` : ""}`
  )
  .join("\n")}

Strengths:
${abilities.map(({ title, desc }) => `- ${title}: ${desc}`).join("\n")}

Education:
${educationCards
  .map(
    ({ qualification, institution, date }) =>
      `- ${qualification}, ${institution} (${date})`
  )
  .join("\n")}

Skills: ${techMarquee.join(", ")}
Languages: ${contactDetails.languages}
LinkedIn: ${contactDetails.linkedinUrl}`;

/** The conversation from the request body, or null if it isn't one we accept. */
function readMessages(body: unknown): ChatMessage[] | null {
  const messages = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(messages)) return null;
  if (messages.length === 0 || messages.length > MAX_MESSAGES) return null;

  const read: ChatMessage[] = [];
  for (const message of messages) {
    const { role, content } = (message ?? {}) as Record<string, unknown>;
    if (typeof content !== "string" || !content.trim()) return null;
    if (role === "user") {
      if (content.length > MAX_QUESTION_CHARS) return null;
      read.push({ role, content });
    } else if (role === "assistant") {
      read.push({ role, content: content.slice(0, MAX_ANSWER_CHARS) });
    } else {
      return null;
    }
  }
  if (read[0].role !== "user" || read[read.length - 1].role !== "user") {
    return null;
  }
  return read;
}

function ask(messages: ChatMessage[]) {
  // reads ANTHROPIC_API_KEY itself, and throws if there is nothing to use
  const client = new Anthropic({ timeout: 30_000, maxRetries: 1 });
  return client.beta.messages.stream({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    output_config: { effort: "low" },
    system: [
      {
        type: "text",
        text: systemPrompt,
        // the same for every visitor, so it is billed at the cached rate
        // whenever someone has asked something in the last few minutes
        cache_control: { type: "ephemeral" },
      },
    ],
    messages,
    // if a safety check wrongly declines a question, another model answers it
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
}

async function* answerText(stream: ReturnType<typeof ask>) {
  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
  }
  const { stop_reason } = await stream.finalMessage();
  if (stop_reason === "refusal") {
    yield "Sorry, I can’t answer that one. Try asking about Hamdi’s work instead.";
  } else if (stop_reason === "max_tokens") {
    yield "…";
  }
}

export default async function handler(request: Request): Promise<Response> {
  // Another site's page can't send JSON here without a CORS preflight, which
  // this never answers, so only this site can put the chat box to use.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 415 });
  }
  const messages = readMessages(await request.json().catch(() => null));
  if (!messages) return new Response(null, { status: 400 });

  try {
    const stream = ask(messages);
    const text = answerText(stream);
    // Wait for the first words before replying, so that a missing key or an
    // overloaded API is still an error status and not an empty answer.
    const first = await text.next();

    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        if (!first.done) controller.enqueue(encoder.encode(first.value));
      },
      async pull(controller) {
        const next = await text.next();
        if (next.done) controller.close();
        else controller.enqueue(encoder.encode(next.value));
      },
      // the visitor pressed Stop or left: stop paying for the rest
      cancel() {
        stream.abort();
      },
    });
    return new Response(body, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[ask]", error instanceof Error ? error.message : error);
    const busy = error instanceof Anthropic.RateLimitError;
    return new Response(null, { status: busy ? 429 : 503 });
  }
}

export const config = {
  path: "/api/ask",
  // per visitor, enforced by Netlify before this runs
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
