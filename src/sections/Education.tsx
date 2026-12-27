import GlowCard from "@/components/GlowCard";
import TitleHeader from "@/components/TitleHeader";
import { educationCards } from "@/constants";
import { revealDelay, revealRef } from "@/lib/reveal";

const Education = () => {
  return (
    <section id="education" className="flex-center section-padding">
      <div className="w-full h-full md:px-10 px-5">
        <TitleHeader
          title="Education & Foundations"
          sub="🎓 Where the fundamentals come from"
        />

        <div className="md:columns-2 columns-1 mt-16">
          {educationCards.map((card, index) => (
            // the reveal lives on a wrapper: GlowCard is also animated by
            // GSAP in Experience, and the two shouldn't share an element
            <div
              key={card.institution}
              ref={revealRef}
              className="reveal break-inside-avoid-column"
              style={revealDelay(index * 150)}
            >
              <GlowCard>
                {/* the logo goes above the text until the card itself has room
                    for both side by side. The screen's width can't tell: two
                    columns on a tablet are as narrow as one on a phone. */}
                <div className="@container">
                  <div className="flex flex-col-reverse items-start gap-5 @md:flex-row @md:justify-between @md:gap-4">
                    <div>
                      <p className="font-bold">{card.institution}</p>
                      <p className="text-white-50">{card.qualification}</p>
                      <p className="text-white-50 text-sm mt-1">
                        🗓️&nbsp;{card.date}
                      </p>
                    </div>

                    {/* both crests are dark artwork on a transparent background,
                        so they need a light chip to be legible on the dark card;
                        the chip clips each logo's padding to a common height */}
                    <div className="bg-white rounded-lg h-16 px-4 flex-none flex items-center justify-center overflow-hidden">
                      <img
                        src={card.logoPath}
                        alt={`${card.institution} logo`}
                        className={`${card.logoHeightClass ?? "h-10"} w-auto object-contain`}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </div>
                </div>

                <p className="text-white-50 text-lg mt-6">{card.review}</p>
              </GlowCard>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Education;
