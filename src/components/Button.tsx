import PillFace from "@/components/PillFace";

interface ButtonProps {
  text: string;
  href: string;
  icon: "send" | "work";
  className?: string;
}

/**
 * A link styled as a button. In-page links ("#work") are picked up by App's
 * click handler, which mounts the lazy sections first and then scrolls
 * smoothly to the target.
 */
const Button = ({ text, href, icon, className = "" }: ButtonProps) => (
  <a href={href} className={`pill-button ${className}`}>
    <PillFace text={text} icon={icon} />
  </a>
);

export default Button;
