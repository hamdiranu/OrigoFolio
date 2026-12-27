import { useEffect, useState } from "react";

import { contactDetails, navLinks, projects, socialLinks } from "@/constants";
import { revealDelay, revealRef } from "@/lib/reveal";

const MINUTE = 60_000;

const clock = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: contactDetails.timeZone,
});

/** The time where Hamdi is, so a visitor knows whether to expect a reply. */
const LocalTime = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    // wakes up as each minute turns, rather than checking every second
    const timer = setTimeout(
      () => setNow(new Date()),
      MINUTE - (Date.now() % MINUTE)
    );
    return () => clearTimeout(timer);
  }, [now]);

  return <time>{clock.format(now).toLowerCase()}</time>;
};

interface FooterLink {
  name: string;
  url: string;
}

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Projects",
    links: projects.flatMap(({ name, liveUrl }) =>
      liveUrl ? { name, url: liveUrl } : []
    ),
  },
  {
    title: "Explore",
    links: navLinks.map(({ name, link }) => ({ name, url: link })),
  },
  {
    title: "Contact",
    links: [
      { name: "Email", url: `mailto:${contactDetails.email}` },
      { name: "Phone", url: `tel:${contactDetails.phone}` },
      ...socialLinks,
      { name: "Back to top ↑", url: "#hero" },
    ],
  },
];

const newTab = (url: string) =>
  url.startsWith("http")
    ? { target: "_blank", rel: "noreferrer noopener" }
    : undefined;

const name = ["Hamdi", "Ranuharja"];

// the letters rise at different moments, but the same ones on every visit
const letterDelay = (index: number) => revealDelay(((index * 3) % 7) * 70);

const Footer = () => (
  <footer className="footer">
    <div ref={revealRef} className="footer__top reveal">
      <div className="footer__intro">
        <a href={`mailto:${contactDetails.email}`} className="footer__email">
          {contactDetails.email}
        </a>
        <p>
          {contactDetails.location} · <LocalTime /> local time
        </p>
      </div>

      {columns.map(({ title, links }) => (
        <nav key={title} aria-label={title}>
          <h2>{title}</h2>
          <ul>
            {links.map(({ name, url }) => (
              <li key={name}>
                <a href={url} {...newTab(url)}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>

    {/* one span per letter, which a screen reader would spell out; the line
        below has the name for it */}
    <div ref={revealRef} className="footer__name" aria-hidden="true">
      {name.map((word, row) => (
        <span key={word} className="footer__word">
          {[...word].map((letter, index) => (
            <span
              key={index}
              className="footer__letter"
              style={letterDelay(row * name[0].length + index)}
            >
              {letter}
            </span>
          ))}
        </span>
      ))}
    </div>

    <div className="footer__end">
      <p>Built with React, TypeScript and Three.js.</p>
      <p>
        © {new Date().getFullYear()} {name.join(" ")}. All rights reserved.
      </p>
    </div>
  </footer>
);

export default Footer;
