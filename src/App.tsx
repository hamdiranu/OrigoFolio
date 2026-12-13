import { useEffect } from "react";
import { flushSync } from "react-dom";

import LazySection from "@/components/LazySection";
import NavBar from "@/components/NavBar";
import SiteBackground from "@/components/SiteBackground";
import { useTempleScroll } from "@/hooks/useTempleScroll";
import {
  cancelScrollTriggerRefresh,
  loadSection,
  mountAllSections,
  type SectionLoader,
} from "@/lib/sections";
import Hero from "@/sections/Hero";

// Everything below the hero is its own chunk, mounted as it nears the viewport.
// The loaders are module constants so each one is a stable cache key.
const loadShowcase: SectionLoader = () => import("@/sections/ShowcaseSection");
const loadLogoShowcase: SectionLoader = () => import("@/sections/LogoShowcase");
const loadFeatureCards: SectionLoader = () => import("@/sections/FeatureCards");
const loadExperience: SectionLoader = () => import("@/sections/Experience");
const loadTechStack: SectionLoader = () => import("@/sections/TechStack");
const loadEducation: SectionLoader = () => import("@/sections/Education");
const loadContact: SectionLoader = () => import("@/sections/Contact");
const loadFooter: SectionLoader = () => import("@/sections/Footer");

// top to bottom; `anchor` is the id the section carries, and the placeholder
// height is a rough guess at the real one
const lazySections: {
  load: SectionLoader;
  anchor?: string;
  placeholder: string;
}[] = [
  { load: loadShowcase, anchor: "work", placeholder: "min-h-[1100px]" },
  { load: loadLogoShowcase, placeholder: "min-h-[250px]" },
  { load: loadFeatureCards, placeholder: "min-h-[400px]" },
  { load: loadExperience, anchor: "experience", placeholder: "min-h-[1500px]" },
  { load: loadTechStack, anchor: "skills", placeholder: "min-h-[900px]" },
  { load: loadEducation, anchor: "education", placeholder: "min-h-[650px]" },
  { load: loadContact, anchor: "contact", placeholder: "min-h-[1000px]" },
  { load: loadFooter, placeholder: "min-h-[150px]" },
];

const preloadAllSections = () =>
  Promise.all(lazySections.map(({ load }) => loadSection(load)));

/** Brings every section in, then scrolls to the anchor once layout is real. */
async function jumpTo(hash: string, behavior: ScrollBehavior) {
  const id = decodeURIComponent(hash.slice(1));
  if (!id) return;
  await preloadAllSections();
  flushSync(mountAllSections);
  requestAnimationFrame(() => {
    cancelScrollTriggerRefresh();
    document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
  });
}

const App = () => {
  // scroll flies the backdrop's camera along its waypoint spline
  useTempleScroll();

  useEffect(() => {
    // fetch the section chunks while the visitor is still reading the hero —
    // only the code; nothing renders until it's scrolled near
    const timer = window.setTimeout(() => void preloadAllSections(), 2500);

    // in-page links: mount the page first so the target isn't moving while
    // the smooth scroll heads for it
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href^='#']");
      const hash = link?.getAttribute("href");
      if (!hash || hash === "#") return;
      event.preventDefault();
      history.pushState(null, "", hash);
      void jumpTo(hash, "smooth");
    };
    document.addEventListener("click", onClick);

    // arriving on a shared #contact link
    if (location.hash) void jumpTo(location.hash, "auto");

    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <>
      <SiteBackground />

      <div className="site-content">
        <NavBar />
        <Hero />
        {lazySections.map(({ load, anchor, placeholder }, order) => (
          <LazySection
            key={order}
            load={load}
            order={order}
            anchor={anchor}
            placeholderClassName={placeholder}
          />
        ))}
      </div>
    </>
  );
};

export default App;
