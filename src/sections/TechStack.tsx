import ToolOrbit from "@/components/ToolOrbit";
import ToolRing from "@/components/ToolRing";
import { tools } from "@/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { revealRef } from "@/lib/reveal";

const TechStack = () => {
  // the ring needs room for a column of logos on each side
  const isWide = useMediaQuery("(min-width: 1024px)");

  return (
    <div id="skills" className="section-padding">
      <div ref={revealRef} className="stack-heading reveal">
        <p className="stack-heading__label">Skills · {tools.length} tools</p>
        <h1>
          <span>My stack</span> <span>the tools I build and ship with.</span>
        </h1>
      </div>
      {isWide ? <ToolRing tools={tools} /> : <ToolOrbit tools={tools} />}
    </div>
  );
};

export default TechStack;
