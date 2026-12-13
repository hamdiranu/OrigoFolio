import { lazy, Suspense } from "react";

import { useInViewport } from "@/hooks/useInViewport";
import { usePerfTier } from "@/lib/perf";
import type { TechStackIcon } from "@/types";

// react-three-fiber and drei load with the first card that comes into view
const TechIconScene = lazy(() => import("./TechIconScene"));

interface TechIconCardExperienceProps {
  model: TechStackIcon;
}

/** Stand-in for the 3D logo where WebGL isn't on the table. */
const TechIconBadge = ({ model }: TechIconCardExperienceProps) => (
  <div className="w-full h-full flex-center">
    <span className="size-28 rounded-full flex-center bg-white-50/10 border border-white-50/15 text-white-50 text-3xl font-bold tracking-tight">
      {model.badge}
    </span>
  </div>
);

const TechIconCardExperience = ({ model }: TechIconCardExperienceProps) => {
  const tier = usePerfTier();
  const { ref, isVisible, hasBeenVisible } = useInViewport<HTMLDivElement>({
    rootMargin: "300px",
  });

  if (tier === "minimal") return <TechIconBadge model={model} />;

  return (
    <div ref={ref} className="w-full h-full">
      {hasBeenVisible && (
        <Suspense fallback={null}>
          <TechIconScene
            model={model}
            isVisible={isVisible}
            lite={tier === "low"}
          />
        </Suspense>
      )}
    </div>
  );
};

export default TechIconCardExperience;
