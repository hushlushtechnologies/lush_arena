import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

const derive = (pw: string, salt: Buffer, N: number) => new Promise<Buffer>((ok, no) => scrypt(pw.normalize("NFKC"), salt, 32, { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string, N = 2 ** 15) { const salt = randomBytes(16); return `scrypt$${N}$${salt.toString("base64")}$${(await derive(pw, salt, N)).toString("base64")}`; }
export async function verifyPassword(pw: string, stored: string) {
  const [, n, salt, hash] = stored.split("$");
  if (!n || !salt || !hash) return false;
  const want = Buffer.from(hash, "base64");
  return timingSafeEqual(want, await derive(pw, Buffer.from(salt, "base64"), Number(n)));
}
export const token = () => randomBytes(32).toString("base64url");
export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const sixDigits = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/* RFC 6238 time-based one-time passwords */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function newTotpSecret() { return [...randomBytes(20)].map((b) => b.toString(2).padStart(8, "0")).join("").match(/.{5}/g)!.map((b) => B32[parseInt(b, 2)]).join(""); }
export function totp(secret: string, step: number) {
  const key = Buffer.from([...secret].map((c) => B32.indexOf(c).toString(2).padStart(5, "0")).join("").match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", key).update(msg).digest();
  const o = h[19]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/** The 30-second step a code belongs to, or null when it is wrong. One step early or late is allowed for clocks that differ. */
export function totpStep(secret: string, code: string, now = Date.now()) {
  const step = Math.floor(now / 30_000);
  const d = [0, -1, 1].find((x) => timingSafeEqual(Buffer.from(totp(secret, step + x)), Buffer.from(code.padEnd(6).slice(0, 6))));
  return d === undefined ? null : step + d;
}
export const checkTotp = (secret: string, code: string, now = Date.now()) => totpStep(secret, code, now) !== null;
