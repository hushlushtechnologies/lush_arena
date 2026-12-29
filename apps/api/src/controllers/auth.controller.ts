import { Body, Controller, Delete, Get, Headers, HttpCode, Inject, Injectable, Param, Post, Query, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import type { Me } from "@lush/types";
import { changePasswordSchema, codeSchema, confirmPasswordSchema, forgotSchema, loginSchema, registerSchema, resetSchema, twoFactorSchema } from "@lush/validation";
import { AuthService } from "../auth/auth.service";
import { ApiZod, Ip, Loc, notFound, Public, User, zod, type SessionUser } from "../common/http";
import { config, integrations } from "../config";
import { Db } from "../db/database";
import { Bus, Settings } from "../services/core";
import { Membership } from "../services/membership";

@Injectable()
export class MeService {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Membership) private readonly membership: Membership) {}
  async load(u: SessionUser): Promise<Me> {
    await this.membership.current(u.id);
    const plan = await this.membership.plan(u.id);
    const p = await this.db.one(`select p.avatar, p.country, p.created_at, p.is_demo, a.balance, pr.locale, pr.privacy, pr.notifications,
      (select count(*)::int from notifications n where n.user_id = p.id and n.read_at is null) as unread, exists (select 1 from app_auth.totp t where t.user_id = p.id and t.enabled_at is not null) as totp,
      coalesce((select array_agg(game_id) from game_favourites f where f.user_id = p.id), '{}') as favourites, (select status from account_verifications v where v.user_id = p.id order by created_at desc limit 1) as age,
      (select c.value from user_cosmetics uc join cosmetic_products c on c.id = uc.product_id where uc.user_id = p.id and uc.equipped and c.kind = 'accent' limit 1) as accent
      from profiles p left join points_accounts a on a.user_id = p.id left join user_preferences pr on pr.user_id = p.id where p.id = $1`, [u.id]);
    return {
      id: u.id, email: u.email, emailVerified: u.emailVerified, emailCodeOptional: !config.emailCode, username: u.username, displayName: u.displayName, avatar: p!.avatar, country: p!.country, createdAt: new Date(p!.created_at).toISOString(), isDemo: p!.is_demo,
      plan: plan.id, planName: plan.name, entitlements: plan.entitlements, points: Number(p!.balance ?? 0), unread: p!.unread, roles: u.roles, permissions: [...u.permissions], twoFactor: p!.totp, twoFactorLocked: config.staffTwoStep && u.roles.length > 0, favourites: p!.favourites,
      accent: p!.accent && (p!.accent === "gold" || plan.entitlements.includes("accents")) ? p!.accent : null, badge: plan.entitlements.includes("elite_badge") ? "elite" : null, ageVerification: p!.age ?? "none",
      preferences: { locale: p!.locale ?? "en", privacy: p!.privacy, notifications: p!.notifications },
    };
  }
}

@ApiTags("Authentication") @Controller("auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService, @Inject(MeService) private readonly me: MeService, @Inject(Db) private readonly db: Db, @Inject(Settings) private readonly settings: Settings, @Inject(Bus) private readonly bus: Bus) {}
  @Public() @Get("options") async options(@Loc() loc: string) {
    return {
      providers: { google: integrations["Google sign-in"], apple: integrations["Apple sign-in"], phone: integrations["SMS codes"] }, localTools: config.localTools, emailCodeOptional: !config.emailCode, minAge: await this.settings.get("min_age", 18), registrationOpen: await this.settings.get("registration_open", true),
      regions: await this.db.many(`select code, ${loc === "ar" ? "name_ar" : "name"} as name, is_available as available from regions order by 2`),
    };
  }
  @Public() @Get("me") async current(@User() u?: SessionUser) { return u ? this.me.load(u) : null; }
  @Public() @Post("register") @ApiZod(registerSchema) async register(@Body(zod(registerSchema)) d: any, @Res({ passthrough: true }) res: Response, @Ip() ip: string, @Headers("user-agent") ua = "") { await this.auth.register(d, res, { ip, ua }); return { ok: true }; }
  @Public() @HttpCode(200) @Post("login") @ApiZod(loginSchema) login(@Body(zod(loginSchema)) d: any, @Res({ passthrough: true }) res: Response, @Ip() ip: string, @Headers("user-agent") ua = "") { return this.auth.login(d.email, d.password, "web", res, { ip, ua }); }
  @Public() @HttpCode(200) @Post("login/2fa") @ApiZod(twoFactorSchema) async second(@Body(zod(twoFactorSchema)) d: any, @Res({ passthrough: true }) res: Response, @Ip() ip: string, @Headers("user-agent") ua = "") { await this.auth.loginSecondStep(d.challenge, d.code, "web", res, { ip, ua }); return { ok: true }; }
  @Public() @HttpCode(200) @Post("logout") async logout(@User() u: SessionUser | undefined, @Res({ passthrough: true }) res: Response) { await this.auth.logout(u, "web", res); if (u) this.bus.emit("signout", u.id); return { ok: true }; }
  @HttpCode(200) @Post("verify") @ApiZod(codeSchema) async verify(@User() u: SessionUser, @Body(zod(codeSchema)) d: any, @Ip() ip: string) { await this.auth.verifyEmail(u, d.code, ip); return { ok: true }; }
  @HttpCode(200) @Post("verify/resend") async resend(@User() u: SessionUser) { await this.auth.sendCode(u.id, "verify_email"); return { ok: true }; }
  @Public() @HttpCode(200) @Post("forgot") @ApiZod(forgotSchema) async forgot(@Body(zod(forgotSchema)) d: any, @Ip() ip: string) { await this.auth.forgot(d.email, ip); return { ok: true }; }
  @Public() @HttpCode(200) @Post("reset") @ApiZod(resetSchema) async reset(@Body(zod(resetSchema)) d: any, @Ip() ip: string, @Headers("user-agent") ua = "") { await this.auth.reset(d.email, d.code, d.password, { ip, ua }); return { ok: true }; }
  @HttpCode(200) @Post("password") @ApiZod(changePasswordSchema) async password(@User() u: SessionUser, @Body(zod(changePasswordSchema)) d: any, @Ip() ip: string, @Headers("user-agent") ua = "") { await this.auth.changePassword(u, d.current, d.password, { ip, ua }); return { ok: true }; }
  @HttpCode(200) @Post("2fa/begin") begin(@User() u: SessionUser) { return this.auth.beginTotp(u); }
  @HttpCode(200) @Post("2fa/enable") async enable(@User() u: SessionUser, @Body(zod(codeSchema)) d: any, @Ip() ip: string, @Headers("user-agent") ua = "") { await this.auth.enableTotp(u, d.code, { ip, ua }); return { ok: true }; }
  @HttpCode(200) @Post("2fa/disable") async disable(@User() u: SessionUser, @Body(zod(confirmPasswordSchema)) d: any, @Ip() ip: string, @Headers("user-agent") ua = "") { await this.auth.disableTotp(u, d.password, { ip, ua }); return { ok: true }; }
  /** Opens one live connection (rooms, matches, notices). Guests get one too, for watching public rooms. */
  @Public() @HttpCode(200) @Post("live-ticket") ticket(@User() u: SessionUser | undefined, @Ip() ip: string) { return { ticket: this.auth.liveTicket(u, ip) }; }
  @Get("sessions") sessions(@User() u: SessionUser) { return this.auth.sessions(u); }
  @Delete("sessions/:id") async revoke(@User() u: SessionUser, @Param("id") id: string) { await this.auth.revoke(u, id); return { ok: true }; }
  @Get("activity") activity(@User() u: SessionUser) { return this.db.many(`select kind, severity, ip, user_agent as "userAgent", created_at as "createdAt" from security_events where user_id = $1 order by created_at desc limit 30`, [u.id]); }
  @HttpCode(200) @Post("delete-account") async remove(@User() u: SessionUser, @Body(zod(confirmPasswordSchema)) d: any, @Res({ passthrough: true }) res: Response) { await this.auth.deleteAccount(u, d.password, res); this.bus.emit("signout", u.id); return { ok: true }; }

  /* Local tools: 404 in production */
  @Public() @Get("local/mailbox") mailbox(@Query("email") email = "") {
    if (!config.localTools) throw notFound();
    return this.db.many(`select id, to_email as "to", subject, body, created_at as "createdAt" from email_outbox where ($1::text = '' or lower(to_email) = lower($1::text)) order by created_at desc limit 20`, [email]);
  }
  @Public() @Get("local/demo-accounts") async demoAccounts() {
    if (!config.localTools) throw notFound();
    const { demoAccounts } = await import("../../../../supabase/seed/demo");
    const present = new Set((await this.db.many("select u.email from auth.users u join profiles p on p.id = u.id where p.is_demo")).map((r) => r.email));
    return demoAccounts.filter((a) => present.has(a.email)).map(({ email, password, label, staff }) => ({ email, password, label, staff }));
  }
}
