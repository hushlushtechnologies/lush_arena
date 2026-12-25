import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { config } from "./config";
import { Db } from "./db/database";

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ["error", "warn", "log"], abortOnError: false });
  app.set("trust proxy", "loopback");
  app.disable("x-powered-by");
  app.useBodyParser("json", { limit: "400kb" });
  app.use(helmet({ contentSecurityPolicy: config.production ? undefined : false }));
  const doc = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle("LUSH ARENA API").setVersion("0.1.0").setDescription("Free-play entertainment platform. Virtual points have no monetary value. Real-time events are described in docs/api.md.").addCookieAuth("la_session").build());
  if (!config.production) SwaggerModule.setup("docs", app, doc);
  const close = async () => { try { await app.close(); await app.get(Db).close(); } finally { process.exit(0); } };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
  return { app, doc };
}
