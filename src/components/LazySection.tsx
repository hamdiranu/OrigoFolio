import { useEffect, useRef, useState, type ComponentType } from "react";

import {
  getLoadedSection,
  isMountAll,
  loadSection,
  noteSectionMounted,
  onMountAll,
  type SectionLoader,
} from "@/lib/sections";

interface LazySectionProps {
  load: SectionLoader;
  /** Position on the page, top to bottom. */
  order: number;
  /** Id of the section inside, held by the placeholder until it mounts so
   *  anchor links still have somewhere to land. */
  anchor?: string;
  /** Rough height of the real section, so the page is about the right length
   *  and the scrollbar doesn't jump much as sections arrive. */
  placeholderClassName: string;
}

/**
 * Renders nothing but a sized placeholder until the visitor scrolls within
 * about a screen of it, then loads and mounts the section in its place. Once
 * mounted it stays mounted, so scrolling back up never rebuilds anything.
 */
const LazySection = ({
  load,
  order,
  anchor,
  placeholderClassName,
}: LazySectionProps) => {
  const placeholderRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(isMountAll);
  const [Section, setSection] = useState<ComponentType | undefined>(() =>
    getLoadedSection(load)
  );

  useEffect(() => onMountAll(() => setNear(true)), []);

  useEffect(() => {
    if (near) return;
    const node = placeholderRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "75% 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [near]);

  // already fetched (idle preload, or an anchor jump) → render in this pass
  const Ready = near ? (Section ?? getLoadedSection(load)) : undefined;

  useEffect(() => {
    if (!near || Ready) return;
    let alive = true;
    loadSection(load).then((Component) => {
      if (alive) setSection(() => Component);
    });
    return () => {
      alive = false;
    };
  }, [near, Ready, load]);

  const mounted = Boolean(Ready);
  useEffect(() => {
    if (mounted) noteSectionMounted(order);
  }, [mounted, order]);

  if (Ready) return <Ready />;

  return (
    <div
      ref={placeholderRef}
      id={anchor}
      className={placeholderClassName}
      aria-hidden="true"
    />
  );
};

export default LazySection;
