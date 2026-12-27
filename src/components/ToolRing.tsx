import type { CSSProperties } from "react";

import { useInViewport } from "@/hooks/useInViewport";
import { besideRing } from "@/lib/toolLayout";
import type { Tool } from "@/types";

interface ToolRingProps {
  tools: Tool[];
}

/**
 * Wide-screen skills: a ring with one pin per tool and the logos scattered
 * either side. Scrolling to it lights the pins one by one, clockwise, each
 * with its logo; after that the ring turns slowly. All of the motion is CSS
 * (`.tool-ring` in index.css), timed from each item's `--i`.
 */
const ToolRing = ({ tools }: ToolRingProps) => {
  const { ref, isVisible, hasBeenVisible } =
    useInViewport<HTMLDivElement>("-20% 0px");
  const step = 360 / tools.length;

  return (
    <div
      ref={ref}
      className="tool-ring"
      data-live={hasBeenVisible}
      data-resting={!isVisible}
      style={{ "--count": tools.length } as CSSProperties}
    >
      <svg className="tool-ring__dial" viewBox="-160 -160 320 320" aria-hidden="true">
        <defs>
          <linearGradient
            id="tool-ray"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="-108"
            x2="0"
            y2="-66"
          >
            <stop stopColor="#fff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle className="tool-ring__late tool-ring__track" r="118" />
        {tools.map(({ name }, i) => (
          <g key={name} transform={`rotate(${i * step})`}>
            <path
              className="tool-ring__late"
              d="M-1.3 -108H1.3L0.3 -66H-0.3Z"
              fill="url(#tool-ray)"
            />
            <g className="tool-ring__pin" style={{ "--i": i } as CSSProperties}>
              <path d="M0 -136V-117" />
              <circle cy="-138" r="5" />
            </g>
            <circle
              className="tool-ring__dot"
              cy="-146"
              r="1.7"
              transform={`rotate(${step / 2})`}
              style={{ "--i": i } as CSSProperties}
            />
          </g>
        ))}
      </svg>

      <p className="tool-ring__centre">
        {tools.length} tools.
        <br />
        One front end.
      </p>

      <ul>
        {tools.map(({ name, icon }, i) => {
          const { x, y } = besideRing(i, tools.length);
          return (
            <li
              key={name}
              className="tool-ring__tool"
              style={{ "--i": i, left: `${x}%`, top: `${y}%` } as CSSProperties}
            >
              <img src={icon} alt="" />
              {name}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ToolRing;
