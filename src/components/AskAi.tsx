import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { aiQuestions } from "@/constants";
import {
  AskAiError,
  MAX_QUESTION_CHARS,
  askAi,
  type ChatMessage,
} from "@/lib/askAi";
import { revealDelay, revealRef } from "@/lib/reveal";

const errorText = (error: unknown) =>
  error instanceof AskAiError && error.busy
    ? "That’s a lot of questions at once. Wait a minute, then try again."
    : "The AI can’t answer right now. Try again, or send me a message with the form.";

/** Answers are plain text, so the only thing to dress up is a web address. */
const withLinks = (text: string) =>
  text.split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]’”])/).map((part, index) =>
    index % 2 ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noreferrer noopener"
        className="underline underline-offset-4 hover:text-white"
      >
        {part}
      </a>
    ) : (
      part
    )
  );

/**
 * A chat where Claude answers questions about the portfolio, through
 * netlify/functions/ask.mts. The conversation lives in this component only:
 * nothing is stored, and a reload starts over.
 */
const AskAi = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [answering, setAnswering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  // Whether to keep the newest text in view: yes, unless the reader has
  // scrolled up. Measured just before each change to the log, because a scroll
  // event can arrive after the next piece of the answer already has.
  const follow = useRef(true);
  const checkFollow = () => {
    if (!log.current) return;
    const { scrollHeight, scrollTop, clientHeight } = log.current;
    follow.current = scrollHeight - scrollTop - clientHeight < 24;
  };

  useEffect(() => () => request.current?.abort(), []);

  useLayoutEffect(() => {
    if (follow.current && log.current) {
      log.current.scrollTop = log.current.scrollHeight;
    }
  }, [messages, error]);

  const answer = async (conversation: ChatMessage[]) => {
    const controller = new AbortController();
    request.current = controller;
    follow.current = true;
    setMessages(conversation);
    setError(null);
    setAnswering(true);

    let content = "";
    try {
      await askAi(
        conversation,
        (piece) => {
          content += piece;
          checkFollow();
          setMessages([...conversation, { role: "assistant", content }]);
        },
        controller.signal
      );
    } catch (reason) {
      // stopping an answer is not a failure
      if (!controller.signal.aborted) {
        checkFollow();
        setError(errorText(reason));
      }
    } finally {
      setAnswering(false);
    }
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || answering) return;
    setDraft("");
    void answer([...messages, { role: "user", content }]);
    // a suggested question disappears when it is picked, taking focus with it
    input.current?.focus({ preventScroll: true });
  };

  const retry = () => {
    // drop whatever arrived of the failed answer and ask the same thing again
    const cutOff = messages.at(-1)?.role === "assistant";
    void answer(cutOff ? messages.slice(0, -1) : messages);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (answering) request.current?.abort();
    else send(draft);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Enter also confirms a word in Japanese, Chinese and Korean keyboards
    if (event.nativeEvent.isComposing) return;
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    send(draft);
  };

  const waiting = answering && messages.at(-1)?.role === "user";

  return (
    <div
      ref={revealRef}
      className="card-border contact-card p-6 md:p-10 flex-1 flex flex-col gap-5 reveal"
      style={revealDelay(80)}
    >
      <div>
        <h2 className="text-2xl font-semibold">Ask AI about me</h2>
        <p className="text-white-50 mt-2">
          Claude answers from my experience and projects.
        </p>
      </div>

      <div
        ref={log}
        role="log"
        aria-label="Chat"
        aria-busy={answering}
        tabIndex={0}
        className="h-56 flex flex-col gap-3 overflow-y-auto overscroll-contain rounded-md [scrollbar-width:thin] [scrollbar-color:var(--color-blue-50)_transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70"
      >
        {messages.length === 0 &&
          aiQuestions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => send(question)}
              className="cursor-pointer rounded-[0.625rem] border border-white/15 px-4 py-3 text-left text-white-50 transition-colors hover:border-white-50 hover:text-white focus-visible:border-white focus-visible:outline-none"
            >
              {question}
            </button>
          ))}

        {messages.map(({ role, content }, index) => (
          <p
            key={index}
            className={
              role === "user"
                ? "max-w-[85%] self-end whitespace-pre-line wrap-anywhere rounded-xl rounded-br-sm bg-white-50 px-4 py-2.5 text-black"
                : "max-w-[92%] self-start whitespace-pre-line wrap-anywhere rounded-xl rounded-bl-sm bg-blue-100 px-4 py-2.5 text-white-50"
            }
          >
            <span className="sr-only">{role === "user" ? "You: " : "AI: "}</span>
            {role === "user" ? content : withLinks(content)}
          </p>
        ))}

        {waiting && (
          <p className="self-start rounded-xl rounded-bl-sm bg-blue-100 px-4 py-2.5 text-blue-50 motion-safe:animate-pulse">
            Thinking…
          </p>
        )}

        {error && (
          <div role="alert" className="self-start text-sm text-white-50">
            <p>{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-1 cursor-pointer underline underline-offset-4 hover:text-white"
            >
              Try again
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-stretch gap-2">
        <textarea
          ref={input}
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_QUESTION_CHARS}
          aria-label="Your question"
          placeholder="Ask a question"
          enterKeyHint="send"
          className="min-w-0 flex-1 resize-none field-sizing-content max-h-32 text-base"
        />
        <button
          type="submit"
          disabled={!answering && !draft.trim()}
          className="shrink-0 cursor-pointer rounded-[0.625rem] bg-white-50 px-5 font-medium text-black transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-50"
        >
          {answering ? "Stop" : "Send"}
        </button>
      </form>

      <p className="text-sm text-blue-50">
        AI can make mistakes. Please don’t share private details here.
      </p>
    </div>
  );
};

export default AskAi;
