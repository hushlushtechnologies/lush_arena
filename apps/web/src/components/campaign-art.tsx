import { cn } from "@lush/ui";
import type { Campaign } from "@/lib/campaigns";
import { Figure3, Place, Toy } from "./art";

/** Where the people and the toys stand, from front to back. People are cut by the lower edge, so they stay large. */
const PEOPLE = ["end-[-9%] h-[98%] top-[12%] z-10 md:end-[19%] md:h-[132%] md:top-[9%]", "end-[2%] h-[122%] top-[13%] max-md:hidden", "end-[42%] h-[118%] top-[17%] max-xl:hidden"];
const TOYS = ["end-[3%] top-[8%] h-[72%] z-10 md:end-[6%] md:h-[84%]", "end-[36%] top-[52%] h-[40%] max-md:hidden", "end-[27%] top-[4%] h-[44%] max-md:hidden"];

/** The picture of a banner: the world fades into the colour on the side of the words. In Arabic everything stands on the other side, and nothing is mirrored. */
export function CampaignArt({ art, shape }: { art: Campaign; shape: "hero" | "card" }) {
  const hero = shape === "hero";
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden">
      {art.world && <span className={cn("absolute inset-y-0 end-0 w-[78%]", hero ? "[mask-image:linear-gradient(to_right,transparent,#000_52%)] rtl:[mask-image:linear-gradient(to_left,transparent,#000_52%)]" : "[mask-image:linear-gradient(to_right,transparent_26%,#000_70%)] rtl:[mask-image:linear-gradient(to_left,transparent_26%,#000_70%)]")}><Place name={art.world} first={hero} eager={!hero ? false : undefined} sizes={hero ? "(max-width: 700px) 100vw, 900px" : "(max-width: 700px) 100vw, 640px"} /></span>}
      {art.who?.map((w, i) => (hero || i === 0) && <Figure3 key={w} who={w} eager={hero} sizes={hero ? "320px" : "180px"} className={cn("absolute", hero ? PEOPLE[i] : "end-[7%] top-[8%] h-[150%]")} />)}
      {art.toys?.map((n, i) => <Toy key={n} name={n} eager={hero} sizes="260px" className={cn("absolute w-auto", TOYS[i])} />)}
    </span>
  );
}
