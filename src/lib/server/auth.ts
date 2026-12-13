/**
 * احراز هویت ساده: هش رمز با scrypt و توکن امضاشده با HMAC-SHA256.
 * رمز عبور هرگز به‌صورت خام ذخیره یا برمی‌گردد.
 */

import crypto from "node:crypto";
import { getSecret } from "./store";

/** ساخت هش رمز با نمک تازه */
export function hashPassword(password: string, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return { salt, hash };
}

/** مقایسه‌ی امن (بدون نشت زمانی) */
export function verifyPassword(password: string, salt: string, hash: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 32);
  const stored = Buffer.from(hash, "hex");
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

/** توکن امضاشده برای کلاینت */
export async function signToken(name: string): Promise<string> {
  const secret = await getSecret();
  const body = Buffer.from(JSON.stringify({ name, iat: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/** اعتبارسنجی توکن؛ نامعتبر → null */
export async function verifyToken(token: string | undefined | null): Promise<string | null> {
  if (!token || typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const secret = await getSecret();
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { name?: string };
    return typeof payload.name === "string" ? payload.name : null;
  } catch {
    return null;
  }
}

/** اعتبارسنجی نام نمایشی: ۲ تا ۲۴ کاراکتر حرف/عدد/فاصله/._- */
export function isValidName(name: unknown): name is string {
  if (typeof name !== "string") return false;
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 24) return false;
  return /^[\p{L}\p{N} _.\-]+$/u.test(trimmed);
}

/** اعتبارسنجی رمز عبور: حداقل ۴ و حداکثر ۷۲ کاراکتر */
export function isValidPassword(password: unknown): password is string {
  return typeof password === "string" && password.length >= 4 && password.length <= 72;
}
