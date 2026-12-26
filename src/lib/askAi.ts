/** One turn of the chat. This is also what /api/ask takes. */
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** Long enough to paste the main part of a job description. */
export const MAX_QUESTION_CHARS = 2000;

/** How much of the conversation goes along with each question. */
export const MAX_MESSAGES = 12;

export class AskAiError extends Error {
  /** Too many questions in a short time, so waiting will help. */
  readonly busy: boolean;

  constructor(busy: boolean) {
    super(busy ? "Too many questions" : "No answer");
    this.name = "AskAiError";
    this.busy = busy;
  }
}

/** The latest turns, starting from a question as the API requires. */
function recentTurns(messages: ChatMessage[]) {
  const recent = messages.slice(-MAX_MESSAGES);
  return recent.slice(recent.findIndex(({ role }) => role === "user"));
}

/**
 * Sends the conversation to netlify/functions/ask.mts and hands over the
 * answer piece by piece as it is written.
 */
export async function askAi(
  messages: ChatMessage[],
  onText: (piece: string) => void,
  signal: AbortSignal
) {
  const response = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: recentTurns(messages) }),
    signal,
  });
  // a host without the function may answer with the page itself, so check the
  // type as well as the status
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !response.body || !type.startsWith("text/plain")) {
    throw new AskAiError(response.status === 429);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let empty = true;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const piece = decoder.decode(value, { stream: true });
    if (!piece) continue;
    empty = false;
    onText(piece);
  }
  if (empty) throw new AskAiError(false);
}
