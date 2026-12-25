export const SECTIONS = ["profile", "security", "privacy", "notifications", "appearance", "play", "account"] as const;
export type Section = (typeof SECTIONS)[number];
