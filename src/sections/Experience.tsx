import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import GlowCard from "@/components/GlowCard";
import TitleHeader from "@/components/TitleHeader";
import { expCards } from "@/constants";

gsap.registerPlugin(ScrollTrigger);

const Experience = () => {
  // Scoped: Education reuses the .timeline-card class, and with sections now
  // mounting independently these selectors must only ever see this section.
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(() => {
    // Loop through each timeline card and animate them in
    // as the user scrolls to each card
    gsap.utils.toArray<HTMLElement>(".timeline-card").forEach((card) => {
      // Animate the card coming in from the left
      // and fade in
      gsap.from(card, {
        // Move the card in from the left
        xPercent: -100,
        // Make the card invisible at the start
        opacity: 0,
        // Set the origin of the animation to the left side of the card
        transformOrigin: "left left",
        // Animate over 1 second
        duration: 1,
        // Use a power2 ease-in-out curve
        ease: "power2.inOut",
        // Trigger the animation when the card is 80% of the way down the screen
        scrollTrigger: {
          // The card is the trigger element
          trigger: card,
          // Trigger the animation when the card is 80% down the screen
          start: "top 80%",
        },
      });
    });

    // Draw the timeline in as the user scrolls. This used to be done by
    // shrinking an opaque black bar that covered the line — which only read as
    // invisible while the page behind it was black. With the temple backdrop
    // showing through, the line grows from its own top instead.
    gsap.set(".gradient-line", { transformOrigin: "top top", scaleY: 0 });
    gsap.to(".gradient-line", {
      ease: "power1.inOut",
      scrollTrigger: {
        trigger: ".timeline-wrapper",
        start: "top center",
        end: "70% center",
        onUpdate: (self) => {
          gsap.to(".gradient-line", {
            scaleY: self.progress,
          });
        },
      },
    });

    // Loop through each expText element and animate them in
    // as the user scrolls to each text element
    gsap.utils.toArray<HTMLElement>(".expText").forEach((text) => {
      // Animate the text opacity from 0 to 1
      // and move it from the left to its final position
      // over 1 second with a power2 ease-in-out curve
      gsap.from(text, {
        // Set the opacity of the text to 0
        opacity: 0,
        // Move the text from the left to its final position
        // (xPercent: 0 means the text is at its final position)
        xPercent: 0,
        // Animate over 1 second
        duration: 1,
        // Use a power2 ease-in-out curve
        ease: "power2.inOut",
        // Trigger the animation when the text is 60% down the screen
        scrollTrigger: {
          // The text is the trigger element
          trigger: text,
          // Trigger the animation when the text is 60% down the screen
          start: "top 60%",
        },
      });
    }, "<"); // position parameter - insert at the start of the animation
  }, { scope: sectionRef });

  return (
    <section
      ref={sectionRef}
      id="experience"
      className="flex-center md:mt-40 mt-20 section-padding xl:px-0"
    >
      <div className="w-full h-full md:px-20 px-5">
        <TitleHeader
          title="Professional Work Experience"
          sub="💼 My Career Overview"
        />
        <div className="mt-32 relative">
          <div className="relative z-50 xl:space-y-32 space-y-10">
            {expCards.map((card) => (
              <div key={card.company} className="exp-card-wrapper">
                <div className="xl:w-2/6">
                  <GlowCard index={0}>
                    <div className="mb-5">
                      <p className="text-white-50 text-lg">{card.review}</p>
                    </div>
                    <div>
                      {/* logos vary in aspect ratio, so pin the height and
                          let width follow rather than rendering them raw */}
                      <img
                        src={card.imgPath}
                        alt={`${card.company} logo`}
                        className={`${card.imgHeightClass ?? "h-10"} w-auto object-contain`}
                      />
                    </div>
                  </GlowCard>
                </div>
                <div className="xl:w-4/6">
                  <div className="flex items-start">
                    <div className="timeline-wrapper">
                      <div className="gradient-line w-1 h-full" />
                    </div>
                    <div className="expText flex xl:gap-20 md:gap-10 gap-5 relative z-20">
                      <div className="timeline-logo">
                        <img src={card.logoPath} alt="logo" />
                      </div>
                      <div>
                        <h1 className="font-semibold text-3xl">
                          {card.company}
                        </h1>
                        <p className="mt-2 text-lg text-[#839CB5]">
                          {card.title}
                        </p>
                        <p className="my-5 text-white-50">
                          🗓️&nbsp;{card.date}
                        </p>
                        <p className="text-[#839CB5] italic">
                          Responsibilities
                        </p>
                        <ul className="list-disc ms-5 mt-5 flex flex-col gap-5 text-white-50">
                          {card.responsibilities.map(
                            (responsibility, index) => (
                              <li key={index} className="text-lg">
                                {responsibility}
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Experience;
