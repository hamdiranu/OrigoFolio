type LiveDemoButtonProps = {
  href: string;
  /** Accessible name, saying which project's demo this is. */
  label: string;
};

/** The dark pill that opens a project's demo. A light runs round its edge on
 *  hover and keyboard focus (`.live-demo-button` in index.css). */
const LiveDemoButton = ({ href, label }: LiveDemoButtonProps) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer noopener"
    aria-label={label}
    className="live-demo-button"
  >
    <span>
      Live Demo
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </svg>
    </span>
  </a>
);

export default LiveDemoButton;
