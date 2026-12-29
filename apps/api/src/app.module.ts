import { Catch, Global, HttpException, Logger, Module, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import type { Response } from "express";
import { AdminController } from "./admin/admin.controller";
import { AnalyticsController } from "./admin/analytics.controller";
import { AuthService, SessionGuard } from "./auth/auth.service";
import { Identity, LocalIdentity, SupabaseIdentity } from "./auth/identity";
import { RequestGuard } from "./common/http";
import { config } from "./config";
import { AccountController, SocialController, SupportController } from "./controllers/account.controller";
import { AuthController, MeService } from "./controllers/auth.controller";
import { Catalog, CatalogController } from "./controllers/catalog.controller";
import { Db } from "./db/database";
import { seedDemo, seedReference } from "./db/seed";
import { Gateway } from "./rooms/gateway";
import { Rooms } from "./rooms/rooms";
import { Audit, Bus, Mailer, Notifier, Points, Presence, Settings } from "./services/core";
import { Membership } from "./services/membership";
import { Limits, PlayService } from "./services/play";

/** One error shape everywhere: { code, message, fields? }. Internal details stay in the log. */
@Catch()
class Errors implements ExceptionFilter {
  private readonly log = new Logger("Error");
  catch(e: any, host: ArgumentsHost) {
    if (host.getType() !== "http") return;
    const res = host.switchToHttp().getResponse<Response>();
    if (e instanceof HttpException) {
      const b = e.getResponse() as any;
      res.status(e.getStatus()).json(b?.code ? b : { code: e.getStatus() === 404 ? "notFound" : "request", message: b?.message ?? e.message });
    } else if (e?.code === "22P02") res.status(404).json({ code: "notFound", message: "Not found." }); // malformed id
    else if (e?.type === "entity.too.large") res.status(413).json({ code: "tooLarge", message: "That is too large." });
    else { this.log.error(e?.stack ?? e); res.status(500).json({ code: "server", message: "Something went wrong on our side." }); }
  }
}
@Global()
@Module({
  controllers: [AuthController, CatalogController, AccountController, SocialController, SupportController, AnalyticsController, AdminController],
  providers: [
    { provide: Db, useFactory: async () => {
      const db = await new Db().open();
      const applied = await db.migrate();
      if (applied.length) new Logger("Database").log(`Applied ${applied.join(", ")}`);
      await seedReference(db);
      if (config.seedDemo && (await seedDemo(db))) new Logger("Database").log("Loaded labelled demo data");
      // Rooms live in memory, so anything still open from a previous run has ended.
      if (!(await db.ownsRooms())) { new Logger("Database").warn("The website online uses this database right now. Its rooms and matches were left alone. What you change here is live."); return db; }
      await db.run("update rooms set status = 'closed', closed_at = now() where status <> 'closed'");
      await db.run("update matches set status = 'cancelled', ended_at = now(), cancel_reason = 'Server restarted' where status = 'in_progress' and mode = 'multiplayer'");
      return db;
    } },
    { provide: Identity, inject: [Db], useFactory: (db: Db) => (config.supabase ? new SupabaseIdentity(config.supabase) : new LocalIdentity(db)) },
    Settings, Bus, Presence, Notifier, Mailer, Audit, Points, Membership, Limits, PlayService, AuthService, MeService, Catalog, Rooms, Gateway,
    { provide: APP_GUARD, useClass: RequestGuard }, { provide: APP_GUARD, useClass: SessionGuard }, { provide: APP_FILTER, useClass: Errors },
  ],
})
export class AppModule {}
