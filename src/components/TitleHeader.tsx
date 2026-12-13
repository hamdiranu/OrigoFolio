import { revealDelay, revealRef } from "@/lib/reveal";

interface TitleHeaderProps {
  title: string;
  sub: string;
}

const TitleHeader = ({ title, sub }: TitleHeaderProps) => {
  return (
    <div className="flex flex-col items-center gap-5">
      <div ref={revealRef} className="hero-badge reveal">
        <p>{sub}</p>
      </div>
      <div ref={revealRef} className="reveal" style={revealDelay(120)}>
        <h1 className="font-semibold md:text-5xl text-3xl text-center">
          {title}
        </h1>
      </div>
    </div>
  );
};

export default TitleHeader;
