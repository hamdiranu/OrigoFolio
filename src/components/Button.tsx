/**
 * A reusable CTA button component: a link styled as a button. In-page links
 * ("#work") are picked up by App's click handler, which mounts the lazy
 * sections first and then scrolls smoothly to the target.
 */

interface ButtonProps {
  text: string;
  href: string;
  className?: string;
}

const Button = ({ text, href, className }: ButtonProps) => {
  return (
    <a
      href={href}
      className={`${className ?? ""} cta-wrapper`} // Add base + extra class names
    >
      <div className="cta-button group">
        <div className="bg-circle" />
        <p className="text">{text}</p>
        <div className="arrow-wrapper">
          <img src="/images/svg/arrow-down.svg" alt="" />
        </div>
      </div>
    </a>
  );
};

export default Button;
