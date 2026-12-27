import emailjs from "@emailjs/browser";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contactDetails } from "@/constants";
import Contact from "@/sections/Contact";

// so no test can ever send a real email
vi.mock("@emailjs/browser", () => ({ default: { sendForm: vi.fn() } }));

const sendForm = vi.mocked(emailjs.sendForm);
const ok = { status: 200, text: "OK" };
const field = (name: string) => screen.getByLabelText(name);
const messageButton = () =>
  screen.getByRole("button", { name: /send message|sending/i });

async function fillIn() {
  await userEvent.type(field("Your name"), "Sam");
  await userEvent.type(field("Your Email"), "sam@example.com");
  await userEvent.type(field("Your Message"), "Hello");
}

beforeEach(() => {
  sendForm.mockReset();
  vi.stubEnv("VITE_APP_EMAILJS_SERVICE_ID", "service_test");
  vi.stubEnv("VITE_APP_EMAILJS_TEMPLATE_ID", "template_test");
  vi.stubEnv("VITE_APP_EMAILJS_PUBLIC_KEY", "key_test");
});

describe("contact details", () => {
  it("links the email, phone and LinkedIn", () => {
    render(<Contact />);
    const link = (text: string) =>
      screen.getByRole("link", { name: new RegExp(text.replace("+", "\\+")) });
    expect(link(contactDetails.email)).toHaveAttribute(
      "href",
      `mailto:${contactDetails.email}`
    );
    expect(link(contactDetails.phone)).toHaveAttribute(
      "href",
      `tel:${contactDetails.phone}`
    );
    expect(link(contactDetails.linkedin)).toHaveAttribute(
      "href",
      contactDetails.linkedinUrl
    );
  });
});

describe("the message form", () => {
  it("sends what was typed, with the EmailJS settings", async () => {
    let sent: Record<string, unknown> = {};
    sendForm.mockImplementation(async (_service, _template, form) => {
      sent = Object.fromEntries(new FormData(form as HTMLFormElement));
      return ok;
    });
    render(<Contact />);
    await fillIn();
    await userEvent.click(messageButton());

    expect(sendForm).toHaveBeenCalledWith(
      "service_test",
      "template_test",
      expect.any(HTMLFormElement),
      "key_test"
    );
    expect(sent).toEqual({
      name: "Sam",
      email: "sam@example.com",
      message: "Hello",
    });
  });

  it("shows it is sending, and ignores a second press", async () => {
    let finish = () => {};
    sendForm.mockReturnValue(
      new Promise((resolve) => (finish = () => resolve(ok)))
    );
    render(<Contact />);
    await fillIn();
    await userEvent.click(messageButton());

    expect(messageButton()).toHaveTextContent("Sending…");
    expect(messageButton().querySelector(".pill-button__spinner")).toBeVisible();
    expect(messageButton()).toHaveAttribute("aria-disabled", "true");
    expect(field("Your Message")).toHaveAttribute("readonly");
    await userEvent.click(messageButton());
    expect(sendForm).toHaveBeenCalledOnce();

    await act(async () => finish());
    expect(messageButton()).toHaveTextContent("Send Message");
    expect(messageButton().querySelector(".pill-button__spinner")).toBeNull();
  });

  it("confirms a sent message and clears the form", async () => {
    sendForm.mockResolvedValue(ok);
    render(<Contact />);
    await fillIn();
    await userEvent.click(messageButton());

    expect(await screen.findByText("Message sent.")).toBeVisible();
    expect(screen.getByText(/I’ll reply to/)).toHaveTextContent(
      "sam@example.com"
    );
    for (const name of ["Your name", "Your Email", "Your Message"]) {
      expect(field(name)).toHaveValue("");
    }
  });

  it("says when a message wasn't sent, and keeps what was typed", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    sendForm.mockRejectedValue({ status: 412, text: "Gmail refused" });
    render(<Contact />);
    await fillIn();
    await userEvent.click(messageButton());

    const failure = await screen.findByText(/Your message wasn’t sent/);
    expect(failure.closest("p")).toHaveTextContent(contactDetails.email);
    expect(field("Your Message")).toHaveValue("Hello");
    expect(logged).toHaveBeenCalled();

    sendForm.mockResolvedValue(ok);
    await userEvent.click(messageButton());
    expect(await screen.findByText("Message sent.")).toBeVisible();
  });

  it("clears the result once the visitor types again", async () => {
    sendForm.mockResolvedValue(ok);
    render(<Contact />);
    await fillIn();
    await userEvent.click(messageButton());
    await screen.findByText("Message sent.");
    await userEvent.type(field("Your name"), "A");
    expect(screen.queryByText("Message sent.")).toBeNull();
  });

  it("won't send with something missing", async () => {
    render(<Contact />);
    await userEvent.type(field("Your name"), "Sam");
    await userEvent.click(messageButton());
    expect(sendForm).not.toHaveBeenCalled();
  });
});
