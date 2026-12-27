import { useEffect, useState, type CSSProperties } from "react";

import { useInViewport } from "@/hooks/useInViewport";
import { roundedSquare, splitLoops } from "@/lib/toolLayout";
import type { Tool } from "@/types";

interface ToolOrbitProps {
  tools: Tool[];
}

const SHOW_EACH_MS = 2600;

// In the orbit's own 280px square, which index.css scales up to fit the screen.
const OUTER_LOOP = roundedSquare(19, 242, 78);
const INNER_LOOP = roundedSquare(63, 154, 52);

/**
 * Phone skills: the logos travel round two loops while the card below steps
 * through them. Tapping a logo picks it and stops the stepping, so the card
 * doesn't move on while someone is reading it.
 */
const ToolOrbit = ({ tools }: ToolOrbitProps) => {
  const { ref, isVisible } = useInViewport<HTMLDivElement>("0px");
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (!isVisible || picked) return;
    const timer = setInterval(
      () => setActive((current) => (current + 1) % tools.length),
      SHOW_EACH_MS
    );
    return () => clearInterval(timer);
  }, [isVisible, picked, tools.length]);

  const [outer, inner] = splitLoops(tools);
  const { name, icon, kind, note } = tools[active];

  const loop = (items: Tool[], path: string, className: string) => (
    <ul className={className}>
      {items.map((tool, i) => (
        <li
          key={tool.name}
          className="tool-orbit__stop"
          style={
            {
              "--at": i / items.length,
              offsetPath: `path("${path}")`,
            } as CSSProperties
          }
        >
          <button
            type="button"
            aria-label={tool.name}
            aria-pressed={tool === tools[active]}
            onClick={() => {
              setActive(tools.indexOf(tool));
              setPicked(true);
            }}
          >
            <img src={tool.icon} alt="" />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={ref} className="tool-orbit" data-resting={!isVisible}>
      <div className="tool-orbit__fit">
        <div className="tool-orbit__stage">
          <svg viewBox="0 0 280 280" aria-hidden="true">
            <path d={OUTER_LOOP} />
            <path d={INNER_LOOP} />
          </svg>
          <p className="tool-orbit__centre">
            <strong>{tools.length}</strong>
            tools, one front end
          </p>
          {loop(outer, OUTER_LOOP, "tool-orbit__loop")}
          {loop(inner, INNER_LOOP, "tool-orbit__loop tool-orbit__loop--back")}
        </div>
      </div>

      <div className="tool-orbit__card card-border">
        <span className="tool-orbit__card-icon">
          <img src={icon} alt="" />
        </span>
        <div key={name} className="tool-orbit__card-text">
          <p className="tool-orbit__kind">{kind}</p>
          <p className="font-semibold">{name}</p>
          <p className="text-sm text-blue-50">{note}</p>
        </div>
      </div>
    </div>
  );
};

export default ToolOrbit;
