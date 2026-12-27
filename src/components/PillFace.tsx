const icons = {
  send: (
    <>
      <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
      <path d="m21.854 2.147-10.94 10.939" />
    </>
  ),
  work: (
    <>
      <path d="M12 12h.01" />
      <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      <path d="M22 13a18.15 18.15 0 0 1-20 0" />
      <rect width="20" height="14" x="2" y="6" rx="2" />
    </>
  ),
  arrow: (
    <>
      <path d="M4 12h16" />
      <path d="m13 5 7 7-7 7" />
    </>
  ),
};

const Icon = ({ name }: { name: keyof typeof icons }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {icons[name]}
  </svg>
);

interface PillFaceProps {
  text: string;
  icon: "send" | "work";
  /** Shows a spinner in the icon's place. */
  busy?: boolean;
}

/** What goes inside a `.pill-button` (index.css), be it a link or a button. */
const PillFace = ({ text, icon, busy = false }: PillFaceProps) => (
  <>
    <span className="pill-button__label">
      {busy ? <span className="pill-button__spinner" /> : <Icon name={icon} />}
      <span className="pill-button__divider" />
      {text}
    </span>
    <span className="pill-button__end">
      <Icon name="arrow" />
    </span>
  </>
);

export default PillFace;
