import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import type { Server } from "node:http";
import { AppModule } from "./app.module";
import { visitors } from "./common/visitor";
import { config } from "./config";
import { Db } from "./db/database";

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ["error", "warn", "log"], abortOnError: false });
  app.set("trust proxy", "loopback");
  app.disable("x-powered-by");
  // The sites reuse their connections. Node closes a quiet one after 5 seconds, sometimes at the very moment a request arrives on it. A minute is longer than any site or host waits.
  const http = app.getHttpServer() as Server;
  http.keepAliveTimeout = 65_000;
  http.headersTimeout = 70_000;
  app.use(visitors(() => config.visitorSecret)); // first, so everything after it sees the visitor's own address
  // Answers belong to one person. A host between us and the browser may store what is not marked, so everything is.
  app.use((_: Request, res: Response, next: NextFunction) => { res.setHeader("Cache-Control", "private, no-store"); next(); });
  app.useBodyParser("json", { limit: "400kb" });
  app.use(helmet({ contentSecurityPolicy: config.production ? undefined : false }));
  const doc = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle("Nexora Gaming API").setVersion("0.1.0").setDescription("Free-play entertainment platform. Virtual points have no monetary value. Real-time events are described in docs/api.md.").addCookieAuth("la_session").build());
  if (!config.production) SwaggerModule.setup("docs", app, doc);
  const close = async () => { try { await app.close(); await app.get(Db).close(); } finally { process.exit(0); } };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
  return { app, doc };
}
