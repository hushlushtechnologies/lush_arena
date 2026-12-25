import { z } from "zod";
/** Messages are translation keys (namespace "validation"), so web and API share one rule set in two languages. */
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email("email"));
export const password = z.string().min(10, "passwordShort").max(128, "tooLong").regex(/[a-zA-Z\u0600-\u06FF]/, "passwordLetter").regex(/\d/, "passwordDigit");
export const username = z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, "username");
export const displayName = z.string().trim().min(2, "displayName").max(30, "displayName");
export const code = z.string().trim().regex(/^\d{6}$/, "code");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date").refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v), "date");

export const registerSchema = z.object({
  email, password, username, displayName, country: z.string().length(2, "required"), dateOfBirth: isoDate,
  acceptTerms: z.literal(true, "terms"), acceptPrivacy: z.literal(true, "privacy"), marketing: z.boolean().default(false), locale: z.enum(["en", "ar"]).default("en"),
});
export const loginSchema = z.object({ email, password: z.string().min(1, "required").max(128) });
export const twoFactorSchema = z.object({ challenge: z.string().min(20).max(100), code });
export const codeSchema = z.object({ code });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ email, code, password });
export const changePasswordSchema = z.object({ current: z.string().min(1, "required").max(128), password });
export const confirmPasswordSchema = z.object({ password: z.string().min(1, "required").max(128) });

export const profileSchema = z.object({ displayName, username, country: z.string().length(2, "required") });
export const privacySchema = z.object({ profile: z.enum(["public", "friends", "private"]), showOnline: z.boolean(), friendRequests: z.boolean() });
export const notificationPrefsSchema = z.object({ social: z.boolean(), matches: z.boolean(), membership: z.boolean(), news: z.boolean(), email: z.boolean() });
export const limitsSchema = z.object({ dailyMinutes: z.number().int().min(15).max(1440).nullable() });
export const breakSchema = z.object({ kind: z.enum(["day", "week", "month", "six_months", "year"]) });

export const difficulty = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export const startSchema = z.object({ difficulty: difficulty.default(2) });
export const inputLog = z.array(z.array(z.number().int()).min(1).max(8)).max(20_000);
export const finishSchema = z.object({ log: inputLog });

export const roomCreateSchema = z.object({ gameId: z.string().max(40), visibility: z.enum(["public", "private"]), capacity: z.number().int().min(2).max(4), difficulty: difficulty.default(2) });
export const roomCode = z.string().trim().toUpperCase().regex(/^[A-Z2-9]{6}$/, "roomCode");
export const chatSchema = z.object({ body: z.string().trim().min(1).max(200) });

export const subscribeSchema = z.object({ planId: z.enum(["plus", "elite"]), period: z.enum(["monthly", "annual"]) });
export const reportSchema = z.object({ username, reason: z.enum(["cheating", "abusive_chat", "inappropriate_name", "unsporting", "other"]), detail: z.string().trim().max(1000).default(""), matchId: z.uuid().optional() });
export const groupSchema = z.object({ name: z.string().trim().min(3, "groupName").max(40, "groupName"), description: z.string().trim().max(200).default("") });
export const ticketSchema = z.object({
  category: z.enum(["technical", "game_result", "account", "subscription", "feedback", "other"]), priority: z.enum(["low", "normal", "high"]).default("normal"),
  subject: z.string().trim().min(5, "subject").max(120, "tooLong"), body: z.string().trim().min(10, "message").max(4000, "tooLong"), matchId: z.uuid().optional(),
});
export const replySchema = z.object({ body: z.string().trim().min(1, "required").max(4000, "tooLong") });
