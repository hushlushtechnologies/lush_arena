import type { Db } from "../db/database";
import type { Audit, Notifier } from "../services/core";

/** Takes the authenticator app off an account and ends every session. Two ways lead here: another Super Admin in the portal, or the command on the server when the only one lost their phone. */
export async function resetTwoStep(db: Db, audit: Audit, notify: Notifier | null, userId: string) {
  await db.run("delete from app_auth.totp where user_id = $1", [userId]);
  await db.run("update app_auth.sessions set revoked_at = now() where user_id = $1 and revoked_at is null", [userId]);
  await db.run("update app_auth.one_time_codes set used_at = now() where user_id = $1 and kind = 'login_2fa' and used_at is null", [userId]);
  await audit.security(userId, "2fa_reset", "warning", "", "");
  await notify?.send(userId, { category: "security", title: "Your two-step sign-in was reset", titleAr: "أُعيد ضبط تسجيل الدخول بخطوتين", body: "You were signed out everywhere. If you did not ask for this, change your password now.", bodyAr: "تم تسجيل خروجك من جميع الأجهزة. إذا لم تطلب ذلك فغيّر كلمة المرور الآن.", link: "/settings/security" });
}
