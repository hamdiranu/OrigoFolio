import { abilities } from "@/constants";
import { revealDelay, revealRef } from "@/lib/reveal";

const FeatureCards = () => (
  <div className="w-full padding-x-lg">
    <div className="mx-auto grid-3-cols">
      {abilities.map(({ imgPath, title, desc }, index) => (
        <div
          key={title}
          ref={revealRef}
          className="card-border rounded-xl p-8 flex flex-col gap-4 reveal"
          style={revealDelay(index * 120)}
        >
          <div className="size-14 flex items-center justify-center rounded-full">
            <img src={imgPath} alt="" />
          </div>
          <h3 className="text-white text-2xl font-semibold mt-2">{title}</h3>
          <p className="text-white-50 text-lg">{desc}</p>
        </div>
      ))}
    </div>
  </div>
);

export default FeatureCards;
