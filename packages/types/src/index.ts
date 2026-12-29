export * from "./admin";
export type Locale = "en" | "ar";
export type PlanId = "free" | "plus" | "elite";
export type GameStatus = "draft" | "coming_soon" | "published" | "maintenance" | "retired";

export interface Game {
  id: string; slug: string; name: string; short: string; description: string; instructions: string; category: string; categoryName: string; alsoIn: string[];
  provider: string; providerName: string; developer: string; artwork: string; devices: string[]; minPlayers: number; maxPlayers: number; durationSeconds: number;
  difficulty: "easy" | "medium" | "hard"; modes: string[]; releaseDate: string | null; version: string; status: GameStatus; playable: boolean; featured: boolean; original: boolean;
  popularity: number; accessibility: string; playingNow: number;
}
export interface Category { id: string; name: string; icon: string; count: number }
export interface Me {
  id: string; email: string; emailVerified: boolean; /** Rooms are open without the code, for a review. */ emailCodeOptional: boolean; username: string; displayName: string; avatar: string; country: string; createdAt: string; isDemo: boolean;
  plan: PlanId; planName: string; entitlements: string[]; points: number; unread: number; roles: string[]; permissions: string[]; twoFactor: boolean; /** Staff cannot switch it off where it is required. */ twoFactorLocked: boolean; favourites: string[];
  accent: string | null; badge: string | null; ageVerification: "pending" | "approved" | "rejected" | "none";
  preferences: { locale: Locale; privacy: Privacy; notifications: Record<string, boolean> };
}
export interface Privacy { profile: "public" | "friends" | "private"; showOnline: boolean; friendRequests: boolean }
export interface PlayerCard { id: string; username: string; displayName: string; avatar: string; country: string; online: boolean; isDemo: boolean; badge: string | null }
export interface VerifiedResult {
  matchId: string; score: number; stats: Record<string, number>; personalBest: boolean; previousBest: number; pointsEarned: number; achievements: { id: string; name: string; icon: string }[]; saved: boolean;
}

/** Real-time contract shared by the gateway and the web client. */
export interface RoomPlayer { id: string; username: string; displayName: string; avatar: string; seat: number; ready: boolean; connected: boolean; score: number; finished: boolean; wantsRematch: boolean; badge: string | null }
export type RoomPhase = "lobby" | "countdown" | "playing" | "results" | "closed";
export interface RoomResult { userId: string; score: number; outcome: "win" | "loss" | "draw" | "forfeit"; stats: Record<string, number>; pointsEarned: number }
export interface RoomState {
  code: string; gameId: string; visibility: "public" | "private" | "matchmaking"; capacity: number; difficulty: 1 | 2 | 3; hostId: string; phase: RoomPhase; players: RoomPlayer[]; spectators: number;
  startsAt: number | null; endsAt: number | null; matchId: string | null; seed: number | null;
  xo: { board: number[]; turn: string; marks: Record<string, 1 | 2>; turnEndsAt: number; line: number[] | null } | null;
  results: RoomResult[] | null; note: string | null; /** How many matches this room has started, this one included. Only for show. */ round: number; serverNow: number;
}
export interface RoomChat { id: string; userId: string; name: string; body: string; at: string }
