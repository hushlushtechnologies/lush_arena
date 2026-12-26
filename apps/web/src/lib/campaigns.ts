import type { StaticImageData } from "next/image";
import escapeCard from "@/art/campaign-lush-escape-card-v1.webp";
import escapeHero from "@/art/campaign-lush-escape-hero-v1.webp";
import escapePhone from "@/art/campaign-lush-escape-phone-v1.webp";
import clashCard from "@/art/campaign-lush-clash-card-v1.webp";
import clashHero from "@/art/campaign-lush-clash-hero-v1.webp";
import clashPhone from "@/art/campaign-lush-clash-phone-v1.webp";
import huntCard from "@/art/campaign-lush-hunt-card-v1.webp";
import huntHero from "@/art/campaign-lush-hunt-hero-v1.webp";
import huntPhone from "@/art/campaign-lush-hunt-phone-v1.webp";
import membershipCard from "@/art/campaign-membership-card-v1.webp";
import membershipHero from "@/art/campaign-membership-hero-v1.webp";
import membershipPhone from "@/art/campaign-membership-phone-v1.webp";
import newCardAr from "@/art/campaign-new-games-card-ar-v1.webp";
import newCard from "@/art/campaign-new-games-card-v1.webp";
import newHeroAr from "@/art/campaign-new-games-hero-ar-v1.webp";
import newHero from "@/art/campaign-new-games-hero-v1.webp";
import newPhoneAr from "@/art/campaign-new-games-phone-ar-v1.webp";
import newPhone from "@/art/campaign-new-games-phone-v1.webp";
import welcomePhone from "@/art/campaign-welcome-phone-v1.webp";
import welcomeHero from "@/art/hero-welcome-v1.webp";

type Shapes = Record<"hero" | "card" | "phone", StaticImageData>;
/** One campaign drawn for the big banner, the half-width card, and compact for phones and tablets. The side where the text goes is empty. */
export interface Campaign extends Shapes {
  ground: string;
  /** The picture is bright, so its text is dark. */ bright?: boolean;
  /** Phones show the middle of the wide drawing: LUSH Bot stays large there. */ cropOnPhones?: boolean;
  /** Pictures with letters in them can't be mirrored for Arabic, so they are drawn a second time. */ ar?: Shapes;
}

export const WELCOME: Campaign = { hero: welcomeHero, card: welcomePhone, phone: welcomePhone, ground: "#c98a12", bright: true, cropOnPhones: true };
/** The keys are what an administrator types as "Artwork key" of a banner. */
export const CAMPAIGNS: Record<string, Campaign | undefined> = {
  arena: WELCOME,
  "lush-hunt": { hero: huntHero, card: huntCard, phone: huntPhone, ground: "#0a4034" },
  "lush-escape": { hero: escapeHero, card: escapeCard, phone: escapePhone, ground: "#1a2a66" },
  "lush-clash": { hero: clashHero, card: clashCard, phone: clashPhone, ground: "#7a1a86" },
  membership: { hero: membershipHero, card: membershipCard, phone: membershipPhone, ground: "#2a2118" },
  "new-games": { hero: newHero, card: newCard, phone: newPhone, ground: "#0b5a78", ar: { hero: newHeroAr, card: newCardAr, phone: newPhoneAr } },
};
