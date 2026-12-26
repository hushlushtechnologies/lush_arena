import { cn } from "@lush/ui";
import { getImageProps } from "next/image";
import type { Campaign } from "@/lib/campaigns";

/**
 * A drawing stands at the end side at its full height, so nothing of it is cut off, and its start fades into the colour of the banner.
 * Below 90rem there isn't enough room beside the text for the wide drawings, so the compact one is shown. In Arabic it is mirrored, unless it has its own Arabic drawing.
 * The hero is at the top of the page and must not wait.
 */
export function CampaignArt({ art, shape, locale }: { art: Campaign; shape: "hero" | "card"; locale: string }) {
  const own = locale === "ar" ? art.ar : undefined, set = own ?? art, hero = shape === "hero", crop = hero && art.cropOnPhones;
  const { props } = getImageProps({ src: set[shape], alt: "", unoptimized: true, ...(hero ? { loading: "eager" as const, fetchPriority: "high" as const } : {}) });
  return (
    <picture>
      <source media={crop ? "(min-width: 48rem) and (max-width: 89.99rem)" : "(max-width: 89.99rem)"} srcSet={set.phone.src} width={set.phone.width} height={set.phone.height} />
      <img {...props} alt="" className={cn("absolute inset-y-0 end-0 h-full w-auto max-w-none object-cover", hero ? "md:[mask-image:var(--fade)]" : "[mask-image:var(--fade)]", own ? "object-left [--fade:linear-gradient(to_left,transparent,#000_38%)]" : "object-right [--fade:linear-gradient(to_right,transparent,#000_38%)] rtl:-scale-x-100", crop && "max-md:w-full max-md:object-[41%_50%]")} />
    </picture>
  );
}
