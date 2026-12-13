import { lazy, Suspense, useState } from "react";

import { useInViewport } from "@/hooks/useInViewport";
import { usePerfTier } from "@/lib/perf";

// the desk model alone is ~11 MB, so the scene and its loader are their own
// chunk and nothing is fetched until it's wanted
const ContactScene = lazy(() => import("./ContactScene"));

interface DeskPosterProps {
  onLoad?: () => void;
}

/** What sits in the panel until (or instead of) the 3D desk. */
const DeskPoster = ({ onLoad }: DeskPosterProps) => (
  <div className="w-full h-full min-h-96 flex flex-col items-center justify-center gap-6 p-10 text-center cursor-default">
    <span className="text-7xl" aria-hidden="true">
      🖥️
    </span>
    <p className="text-black-100 text-2xl md:text-3xl font-semibold max-w-sm">
      Let’s build something fast, together.
    </p>
    {onLoad && (
      <button
        type="button"
        onClick={onLoad}
        className="rounded-full bg-black-100 text-white-50 px-6 py-3 font-medium transition-colors hover:bg-black-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black-100"
      >
        Load the 3D desk (11 MB)
      </button>
    )}
  </div>
);

const ContactExperience = () => {
  const tier = usePerfTier();
  const [optedIn, setOptedIn] = useState(false);
  const { ref, hasBeenVisible } = useInViewport<HTMLDivElement>({
    rootMargin: "400px",
  });

  // the full scene loads on its own only where it can be afforded; the low
  // tier gets it on request, and the minimal tier (no WebGL) never does
  const wantScene = tier === "high" ? hasBeenVisible : tier === "low" && optedIn;

  return (
    <div ref={ref} className="w-full h-full">
      {wantScene ? (
        <Suspense fallback={<DeskPoster />}>
          <ContactScene lite={tier !== "high"} />
        </Suspense>
      ) : tier === "high" ? null : (
        <DeskPoster
          onLoad={tier === "low" ? () => setOptedIn(true) : undefined}
        />
      )}
    </div>
  );
};

export default ContactExperience;
