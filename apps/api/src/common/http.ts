import { applyDecorators, createParamDecorator, HttpException, Injectable, SetMetadata, type CanActivate, type ExecutionContext, type PipeTransform } from "@nestjs/common";
import { ApiBody } from "@nestjs/swagger";
import type { Request } from "express";
import type { Locale } from "@lush/types";
import { z, type ZodType } from "zod";
import { config } from "../config";

/** `code` is a stable translation key; `message` is an English fallback for logs and API users. */
export class ApiError extends HttpException {
  constructor(status: number, code: string, message: string, extra: object = {}) { super({ code, message, ...extra }, status); }
}
export const notFound = (what = "Item") => new ApiError(404, "notFound", `${what} not found.`);
export const badRequest = (code: string, message: string) => new ApiError(400, code, message);
export const forbidden = (code = "forbidden", message = "You do not have access to this.") => new ApiError(403, code, message);

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  const fields = Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
  throw new ApiError(422, "validation", "Some details need attention.", { fields });
}
@Injectable()
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}
  transform(value: unknown) { return parse(this.schema, value); }
}
export const zod = <T>(s: ZodType<T>) => new ZodPipe(s);
/** Documents a zod body schema in OpenAPI. */
export const ApiZod = (s: ZodType) => applyDecorators(ApiBody({ schema: z.toJSONSchema(s, { target: "openapi-3.0", io: "input", unrepresentable: "any" }) as never }));

export interface SessionUser { id: string; sessionId: string; email: string; emailVerified: boolean; username: string; displayName: string; permissions: Set<string>; roles: string[] }
export type Req = Request & { user?: SessionUser };
export const PUBLIC = "lush:public";
export const PERMISSION = "lush:permission";
export const Public = () => SetMetadata(PUBLIC, true);
export const Require = (permission: string) => SetMetadata(PERMISSION, permission);
export const User = createParamDecorator((_: unknown, c: ExecutionContext) => c.switchToHttp().getRequest<Req>().user);
export const Loc = createParamDecorator((_: unknown, c: ExecutionContext): Locale => {
  const r = c.switchToHttp().getRequest<Req>();
  return (r.query.locale ?? r.headers["x-locale"]) === "ar" ? "ar" : "en";
});
export const Ip = createParamDecorator((_: unknown, c: ExecutionContext) => c.switchToHttp().getRequest<Req>().ip ?? "");

/** Fixed-window limiter. In memory on purpose: one API instance today; move to Redis when there are two. */
export class RateLimiter {
  private hits = new Map<string, { n: number; reset: number }>();
  take(key: string, max: number, windowMs: number) {
    const now = Date.now();
    if (this.hits.size > 20_000) for (const [k, v] of this.hits) if (v.reset < now) this.hits.delete(k);
    const h = this.hits.get(key);
    if (!h || h.reset < now) { this.hits.set(key, { n: 1, reset: now + windowMs }); return true; }
    return ++h.n <= max;
  }
}
export const limiter = new RateLimiter();
export const limit = (key: string, max: number, windowMs: number) => {
  if (!limiter.take(key, max, windowMs)) throw new ApiError(429, "tooMany", "Too many attempts. Wait a moment and try again.");
};

/** CSRF: SameSite cookies, plus a header that cross-site forms cannot set, plus an origin allow-list. */
@Injectable()
export class RequestGuard implements CanActivate {
  canActivate(c: ExecutionContext) {
    if (c.getType() !== "http") return true;
    const r = c.switchToHttp().getRequest<Req>();
    limit(`ip:${r.ip}`, 900, 60_000);
    if (["GET", "HEAD", "OPTIONS"].includes(r.method)) return true;
    const origin = r.headers.origin;
    if (origin && ![config.webOrigin, config.adminOrigin].includes(origin)) throw forbidden("origin", "This origin is not allowed.");
    if (!r.headers["x-lush-client"]) throw forbidden("csrf", "Missing client header.");
    return true;
  }
}
export const cookies = (header: string | undefined) => Object.fromEntries((header ?? "").split(";").flatMap((p) => { const i = p.indexOf("="); return i < 0 ? [] : [[p.slice(0, i).trim(), decodeURIComponent(p.slice(i + 1).trim())]]; })) as Record<string, string>;
