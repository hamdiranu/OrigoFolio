import LiveDemoButton from "@/components/LiveDemoButton";
import TitleHeader from "@/components/TitleHeader";
import { projects } from "@/constants";
import { revealDelay, revealRef } from "@/lib/reveal";
import type { Project } from "@/types";

interface ProjectCoverProps {
  project: Project;
  /** CSS `sizes`: how wide the cover renders, so the browser picks the
   *  smaller file wherever it's enough. */
  sizes: string;
}

const ProjectCover = ({ project, sizes }: ProjectCoverProps) => {
  const { base, width, height, alt } = project.image;
  return (
    <img
      src={`${base}-1600.webp`}
      srcSet={`${base}-960.webp 960w, ${base}-1600.webp 1600w`}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
};

const AppShowcase = () => {
  const [featured, ...others] = projects;

  return (
    <div id="work" className="app-showcase">
      <div className="w-full">
        <TitleHeader
          title="Project Portfolio"
          sub="🚀 A look at what I’ve built"
        />
        <div className="showcaselayout mt-16">
          <div className="first-project-wrapper">
            <div ref={revealRef} className="image-wrapper reveal">
              <ProjectCover
                project={featured}
                sizes="(min-width: 1280px) 58vw, 92vw"
              />
            </div>
            <div
              ref={revealRef}
              className="text-content reveal"
              style={revealDelay(150)}
            >
              <h2>{featured.title}</h2>
              <p className="text-white-50 md:text-xl">{featured.description}</p>
              {featured.liveUrl && (
                <LiveDemoButton
                  href={featured.liveUrl}
                  label={`View the ${featured.name} live demo`}
                />
              )}
            </div>
          </div>

          <div className="project-list-wrapper">
            {others.map((project, index) => {
              const body = (
                <>
                  <div className="image-wrapper">
                    <ProjectCover
                      project={project}
                      sizes="(min-width: 1280px) 38vw, (min-width: 768px) 46vw, 92vw"
                    />
                  </div>
                  <h2>{project.title}</h2>
                  <p className="project-stack">{project.stack}</p>
                </>
              );

              return (
                <div
                  key={project.name}
                  ref={revealRef}
                  className="project reveal"
                  style={revealDelay(200 + index * 150)}
                >
                  {project.liveUrl ? (
                    <>
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        aria-label={`${project.title} — open the live demo`}
                        className="project-link group"
                      >
                        {body}
                      </a>
                      {/* beside the card's link, not in it: links can't nest */}
                      <div className="mt-3">
                        <LiveDemoButton
                          href={project.liveUrl}
                          label={`View the ${project.name} live demo`}
                        />
                      </div>
                    </>
                  ) : (
                    body
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppShowcase;
