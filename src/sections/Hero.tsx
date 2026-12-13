import AnimatedCounter from "@/components/AnimatedCounter";
import Button from "@/components/Button";
import { words } from "@/constants";
import { revealDelay, revealRef } from "@/lib/reveal";

const Hero = () => {
  return (
    <section id="hero" className="relative overflow-hidden">
      <div
        ref={revealRef}
        className="absolute top-0 left-0 z-10 reveal reveal--fade"
        style={revealDelay(200)}
      >
        <img src="/images/png/bg.png" alt="" width={418} height={327} />
      </div>

      <div className="hero-layout">
        {/* the temple backdrop now carries the visual weight the room scene
            used to, so the hero is text only */}
        <header className="flex flex-col justify-center md:w-full w-screen md:px-20 px-5">
          <div className="flex flex-col gap-7">
            {/* lines arrive one after another once the font is in — see
                lib/reveal.ts */}
            <div className="hero-text">
              <h1 ref={revealRef} className="reveal" style={revealDelay(100)}>
                Front-End Engineer
              </h1>
              <h1 ref={revealRef} className="reveal" style={revealDelay(240)}>
                Building Web Apps
              </h1>
              <h1 ref={revealRef} className="reveal" style={revealDelay(380)}>
                that{" "}
                <span className="slide">
                  <span className="wrapper">
                    {words.map((word, index) => (
                      <span
                        key={index}
                        className="flex items-center md:gap-3 gap-1 pb-2"
                      >
                        <img
                          src={word.imgPath}
                          alt=""
                          className="xl:size-12 md:size-10 size-7 md:p-2 p-1 rounded-full bg-white-50"
                        />
                        <span>{word.text}</span>
                      </span>
                    ))}
                  </span>
                </span>
              </h1>
            </div>

            <p
              ref={revealRef}
              className="text-white-50 md:text-xl relative z-10 pointer-events-none reveal"
              style={revealDelay(540)}
            >
              Hi, I’m Hamdi — a developer from Jakarta who enjoys turning ideas
              <br />
              into elegant, interactive experiences.
            </p>

            {/* flex, so the button's anchor stays a flex item as it was before
                this wrapper existed — inside a plain block it's inline, its
                w-60/md:w-80 is ignored and the inner bar spans the column */}
            <div
              ref={revealRef}
              className="reveal flex"
              style={revealDelay(680)}
            >
              <Button
                text="See My Work"
                className="md:w-80 md:h-16 w-60 h-12"
                id="counter"
              />
            </div>
          </div>
        </header>
      </div>

      <AnimatedCounter />
    </section>
  );
};

export default Hero;
