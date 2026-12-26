import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import emailjs from "@emailjs/browser";

import AskAi from "@/components/AskAi";
import TitleHeader from "@/components/TitleHeader";
import { contactDetails } from "@/constants";
import { revealDelay, revealRef } from "@/lib/reveal";

interface ContactForm {
  name: string;
  email: string;
  message: string;
}

type SendStatus = "idle" | "sending" | "sent" | "failed";

const Contact = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<SendStatus>("idle");
  // the address the last message came from, for the confirmation
  const [sentFrom, setSentFrom] = useState("");
  const sending = status === "sending";
  const [form, setForm] = useState<ContactForm>({
    name: "",
    email: "",
    message: "",
  });

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    // writing another message, so the result of the last one is old news
    setStatus("idle");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending || !formRef.current) return;
    setStatus("sending");

    try {
      await emailjs.sendForm(
        import.meta.env.VITE_APP_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_APP_EMAILJS_TEMPLATE_ID,
        formRef.current,
        import.meta.env.VITE_APP_EMAILJS_PUBLIC_KEY
      );

      setSentFrom(form.email);
      setForm({ name: "", email: "", message: "" });
      setStatus("sent");
    } catch (error) {
      // the form keeps what was typed, so trying again is one click
      console.error("EmailJS Error:", error);
      setStatus("failed");
    }
  };

  return (
    <section id="contact" className="flex-center section-padding">
      <div className="w-full h-full md:px-10 px-5">
        <TitleHeader
          title="Get in Touch – Let’s Connect"
          sub="💬 Open to front-end roles and collaboration"
        />
        <div className="grid-12-cols mt-16">
          <div className="xl:col-span-5 flex flex-col gap-7">
            <div
              ref={revealRef}
              className="card-border rounded-xl p-10 flex flex-col gap-4 reveal"
            >
              <a
                href={`mailto:${contactDetails.email}`}
                className="text-white-50 text-lg hover:text-white transition-colors break-all"
              >
                ✉️&nbsp;&nbsp;{contactDetails.email}
              </a>
              <a
                href={`tel:${contactDetails.phone}`}
                className="text-white-50 text-lg hover:text-white transition-colors"
              >
                📱&nbsp;&nbsp;{contactDetails.phone}
              </a>
              <a
                href={contactDetails.linkedinUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="text-white-50 text-lg hover:text-white transition-colors break-all"
              >
                💼&nbsp;&nbsp;{contactDetails.linkedin}
              </a>
              <p className="text-white-50 text-lg">
                🗣️&nbsp;&nbsp;{contactDetails.languages}
              </p>
            </div>

            <AskAi />
          </div>

          <div
            ref={revealRef}
            className="xl:col-span-7 flex card-border rounded-xl p-10 reveal"
            style={revealDelay(120)}
          >
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="w-full flex flex-col gap-7"
            >
              <div>
                <label htmlFor="name">Your name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  readOnly={sending}
                  placeholder="What’s your good name?"
                  required
                />
              </div>

              <div>
                <label htmlFor="email">Your Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  readOnly={sending}
                  placeholder="What’s your email address?"
                  required
                />
              </div>

              {/* takes up whatever height the left column adds */}
              <div className="flex-1 flex flex-col">
                <label htmlFor="message">Your Message</label>
                <textarea
                  id="message"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  readOnly={sending}
                  placeholder="How can I help you?"
                  className="flex-1"
                  rows={5}
                  required
                />
              </div>

              <div className="flex flex-col">
                {/* aria-disabled rather than disabled, which would drop
                    keyboard focus; handleSubmit ignores a second press */}
                <button type="submit" aria-disabled={sending}>
                  {sending ? (
                    <div className="cta-button cursor-wait gap-3">
                      <div className="bg-circle" />
                      <span className="relative size-5 rounded-full border-2 border-black/25 border-t-black animate-spin" />
                      <p className="relative uppercase md:text-lg text-black">
                        Sending…
                      </p>
                    </div>
                  ) : (
                    <div className="cta-button group">
                      <div className="bg-circle" />
                      <p className="text">Send Message</p>
                      <div className="arrow-wrapper">
                        <img src="/images/svg/arrow-down.svg" alt="arrow" />
                      </div>
                    </div>
                  )}
                </button>

                {/* always here, so screen readers notice when it fills in */}
                <div aria-live="polite">
                  {status === "sent" && (
                    <p className="mt-5 rounded-md border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-emerald-100 wrap-anywhere">
                      <strong>Message sent.</strong> Thank you! I’ll reply to{" "}
                      {sentFrom}.
                    </p>
                  )}
                  {status === "failed" && (
                    <p className="mt-5 rounded-md border border-red-400/50 bg-red-400/10 px-4 py-3 text-red-100 wrap-anywhere">
                      <strong>Your message wasn’t sent.</strong> Try again, or email
                      me at {contactDetails.email}.
                    </p>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
