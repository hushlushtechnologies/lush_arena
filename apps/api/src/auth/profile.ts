import type { Db } from "../db/database";
import type { Points } from "../services/core";

export interface NewPlayer { id: string; username: string; displayName: string; country: string; dateOfBirth: string; terms: string; marketing: boolean; locale: string; welcome: number; demo?: boolean }
/** Everything a new account needs beside its password. Call it inside a transaction, so an account is never half made. */
export async function addProfile(db: Db, points: Points, d: NewPlayer) {
  await db.run("insert into profiles (id, username, display_name, country, is_demo) values ($1,$2,$3,$4,$5)", [d.id, d.username, d.displayName, d.country, Boolean(d.demo)]);
  await db.run("insert into profile_private (user_id, date_of_birth, terms_version, terms_accepted_at, privacy_accepted_at, marketing_consent) values ($1,$2,$3,now(),now(),$4)", [d.id, d.dateOfBirth, d.terms, d.marketing]);
  await db.run("insert into user_preferences (user_id, locale) values ($1,$2)", [d.id, d.locale]);
  await db.run("insert into points_accounts (user_id) values ($1)", [d.id]);
  await db.run("insert into account_verifications (user_id) values ($1)", [d.id]);
  if (d.welcome > 0) await points.move(d.id, d.welcome, "welcome", "Welcome points");
}
