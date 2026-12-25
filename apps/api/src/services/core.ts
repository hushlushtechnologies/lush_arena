import { EventEmitter } from "node:events";
import { Inject, Injectable } from "@nestjs/common";
import type { Locale } from "@lush/types";
import { Db } from "../db/database";

@Injectable()
export class Settings {
  private cache: { at: number; map: Map<string, any> } | null = null;
  constructor(@Inject(Db) private readonly db: Db) {}
  private async all() {
    if (!this.cache || Date.now() - this.cache.at > 5_000) this.cache = { at: Date.now(), map: new Map((await this.db.many("select key, value from system_settings")).map((r) => [r.key, r.value])) };
    return this.cache.map;
  }
  async get<T>(key: string, fallback: T): Promise<T> { return ((await this.all()).get(key) as T) ?? fallback; }
  clear() { this.cache = null; }
}

/** In-process events between services and the real-time gateway. */
@Injectable()
export class Bus extends EventEmitter {
  toUser(userId: string, event: string, data: unknown) { this.emit("user", { userId, event, data }); }
}
@Injectable()
export class Presence {
  private readonly counts = new Map<string, number>();
  readonly playing = new Map<string, string>(); // user -> game
  up(id: string) { this.counts.set(id, (this.counts.get(id) ?? 0) + 1); return this.counts.get(id) === 1; }
  down(id: string) { const n = (this.counts.get(id) ?? 1) - 1; if (n <= 0) this.counts.delete(id); else this.counts.set(id, n); return n <= 0; }
  online(id: string) { return this.counts.has(id); }
  get total() { return this.counts.size; }
  playingNow(game: string) { let n = 0; for (const g of this.playing.values()) if (g === game) n++; return n; }
}

type Category = "social" | "matches" | "membership" | "news" | "security" | "support";
export interface Note { category: Category; title: string; titleAr: string; body?: string; bodyAr?: string; link?: string }
@Injectable()
export class Notifier {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Bus) private readonly bus: Bus) {}
  /** Security and support messages are always delivered; the rest follow the player's preferences. */
  async send(userId: string, n: Note) {
    if (n.category !== "security" && n.category !== "support") {
      const p = await this.db.one("select notifications from user_preferences where user_id = $1", [userId]);
      if (p && p.notifications?.[n.category] === false) return;
    }
    const row = await this.db.one("insert into notifications (user_id, category, title, title_ar, body, body_ar, link) values ($1,$2,$3,$4,$5,$6,$7) returning id",
      [userId, n.category, n.title, n.titleAr, n.body ?? "", n.bodyAr ?? "", n.link ?? null]);
    this.bus.toUser(userId, "notification", { id: row!.id, ...n });
  }
}
@Injectable()
export class Mailer {
  constructor(@Inject(Db) private readonly db: Db) {}
  /** Writes to the outbox. A Resend transport can read the same table once an account exists. */
  async send(to: string, template: string, locale: Locale, vars: Record<string, string>) {
    const t = await this.db.one("select * from email_templates where id = $1", [template]);
    if (!t) throw new Error(`Missing email template ${template}`);
    const fill = (s: string) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
    await this.db.run("insert into email_outbox (to_email, template_id, subject, body) values ($1,$2,$3,$4)", [to, template, fill(locale === "ar" ? t.subject_ar : t.subject), fill(locale === "ar" ? t.body_ar : t.body)]);
  }
}
@Injectable()
export class Audit {
  constructor(@Inject(Db) private readonly db: Db) {}
  async log(e: { actor: string | null; role?: string; action: string; entity: string; entityId?: string; reason?: string; before?: unknown; after?: unknown; ip?: string }) {
    await this.db.run("insert into audit_logs (actor_id, actor_role, action, entity, entity_id, reason, before, after, ip) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9)",
      [e.actor, e.role ?? null, e.action, e.entity, e.entityId ?? null, e.reason ?? null, e.before === undefined ? null : JSON.stringify(e.before), e.after === undefined ? null : JSON.stringify(e.after), e.ip ?? null]);
  }
  async security(userId: string | null, kind: string, severity: "info" | "warning" | "critical", ip: string, ua: string, detail = "") {
    await this.db.run("insert into security_events (user_id, kind, severity, ip, user_agent, detail) values ($1,$2,$3,$4,$5,$6)", [userId, kind, severity, ip, ua.slice(0, 200), detail]);
  }
}
@Injectable()
export class Points {
  constructor(@Inject(Db) private readonly db: Db) {}
  /** The only place balances change: account and ledger move together or not at all. */
  move(userId: string, amount: number, category: string, description: string, o: { matchId?: string; by?: string } = {}) {
    return this.db.tx(async () => {
      const acc = await this.db.one("update points_accounts set balance = balance + $2::int, updated_at = now() where user_id = $1 and balance + $2::int >= 0 returning balance", [userId, amount]);
      if (!acc) return null;
      await this.db.run("insert into points_ledger (user_id, amount, balance_after, category, description, match_id, created_by) values ($1,$2,$3,$4,$5,$6,$7)", [userId, amount, acc.balance, category, description, o.matchId ?? null, o.by ?? null]);
      return acc.balance as number;
    });
  }
}
