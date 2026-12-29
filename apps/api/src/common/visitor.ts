import { createHash, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { Logger } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { VISITOR } from "@lush/types/visitor";

const digest = (v: string) => createHash("sha256").update(v).digest();
/** The one address that answers without the secret: hosts call it to see whether the API is up. */
const OPEN = "/content/status";

/**
 * With VISITOR_SECRET set, only the two websites get an answer, and `req.ip` is the visitor's own address, so limits
 * and security records count people and not the website's host. Without it nothing changes and the headers are ignored.
 */
export function visitors(secret: () => string | null) {
  const log = new Logger("Visitors");
  let told = false;
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.headers[VISITOR.key], address = req.headers[VISITOR.address], want = secret();
    delete req.headers[VISITOR.key]; delete req.headers[VISITOR.address];
    if (!want) return next();
    if (typeof key === "string" && timingSafeEqual(digest(key), digest(want))) {
      if (typeof address === "string" && isIP(address)) Object.defineProperty(req, "ip", { value: address.replace(/^::ffff:(?=\d+\.)/i, ""), configurable: true });
      return next();
    }
    if (req.path === OPEN) return next();
    if (key && !told) { told = true; log.warn("A website sent a different VISITOR_SECRET. Enter the same value for the API, the website and the admin portal."); }
    res.status(403).json({ code: "direct", message: "This address answers the Nexora Gaming websites only." });
  };
}
