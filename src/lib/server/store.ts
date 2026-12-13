/**
 * ذخیره‌ساز داده‌ی کاربران — دو حالت:
 *  ۱) KV (Vercel KV / Upstash REST) وقتی متغیرهای KV_REST_API_URL و
 *     KV_REST_API_TOKEN ست شده‌اند → داده ماندگار است و بین دستگاه‌ها
 *     و استقرارها باقی می‌ماند؛ توکن‌ها هم معتبر می‌مانند.
 *  ۲) فایل JSON برای میزبانی خودپذیر (npm start).
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const KV_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL ?? "";
const KV_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "";

/** آیا ذخیره‌ساز ماندگار (KV) در دسترس است؟ */
export const KV_ENABLED = Boolean(KV_URL && KV_TOKEN);

const KV_DB_KEY = "habithubs:db:v1";
const KV_SECRET_KEY = "habithubs:auth-secret";

/**
 * مسیر داده‌ی حالت فایل: روی Vercel فقط /tmp نوشتنی است (و ماندگار نیست)؛
 * در میزبانی خودپذیر از پوشه‌ی data/ پروژه استفاده می‌شود.
 */
const DATA_DIR = process.env.VERCEL
  ? "/tmp/habithubs-data"
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "leaderboard.json");
const SECRET_PATH = path.join(DATA_DIR, ".auth-secret");

export interface Entry {
  name: string; // نام نمایشی
  hash: string; // هش رمز عبور (scrypt)
  salt: string;
  score: number; // مجموع روزهای ثبت‌شده (از روی پیشرفت محاسبه می‌شود)
  streak: number; // بهترین زنجیره‌ی فعلی کاربر
  habitCount: number; // تعداد عادت‌های فعال
  updatedAt: number; // آخرین همگام‌سازی (ms)
  progress?: string; // فروشگاه کامل پیشرفت کاربر (JSON رشته‌شده)
}

interface DB {
  users: Record<string, Entry>; // کلید: نام به‌صورت حروف کوچک
}

/* ─── کلاینت REST برای Vercel KV / Upstash ─── */

async function kvGet(key: string): Promise<string | null> {
  const res = await fetch(`${KV_URL}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`kv get ${res.status}`);
  const data = (await res.json()) as { result?: string | null };
  return data.result ?? null;
}

async function kvSet(key: string, value: string): Promise<void> {
  const res = await fetch(`${KV_URL}/set/${encodeURIComponent(key)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: value,
  });
  if (!res.ok) throw new Error(`kv set ${res.status}`);
}

/* ─── خواندن و نوشتن پایگاه داده ─── */

let fileCache: DB | null = null;
let kvCache: { db: DB; at: number } | null = null;
const KV_TTL_MS = 1000; // جلوگیری از خواندن‌های پیاپی در یک موج درخواست

function loadFromFile(): DB {
  if (fileCache) return fileCache;
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as DB;
    fileCache = parsed.users && typeof parsed.users === "object" ? parsed : { users: {} };
  } catch {
    fileCache = { users: {} };
  }
  return fileCache;
}

function saveToFile(db: DB) {
  fileCache = db; // حتی اگر نوشتن فایل ممکن نباشد، حافظه‌ی همین نمونه کار می‌کند
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = path.join(DATA_DIR, `.leaderboard-${crypto.randomBytes(6).toString("hex")}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmp, DB_PATH);
  } catch {
    // فایل‌سیستم نوشتنی نیست (مثل serverless بدون KV)؛ داده در حافظه می‌ماند
  }
}

let memSecret: string | null = null;

async function fileSecret(): Promise<string> {
  if (memSecret) return memSecret;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(SECRET_PATH)) {
      fs.writeFileSync(SECRET_PATH, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
    }
    memSecret = fs.readFileSync(SECRET_PATH, "utf8").trim();
  } catch {
    // فایل‌سیستم نوشتنی نیست؛ رمز موقتِ همین نمونه ساخته می‌شود
    memSecret = crypto.randomBytes(32).toString("hex");
  }
  return memSecret;
}

async function load(): Promise<DB> {
  if (!KV_ENABLED) return loadFromFile();
  const now = Date.now();
  if (kvCache && now - kvCache.at < KV_TTL_MS) return kvCache.db;
  try {
    const raw = await kvGet(KV_DB_KEY);
    const parsed = raw ? (JSON.parse(raw) as DB) : null;
    const db = parsed && parsed.users && typeof parsed.users === "object" ? parsed : { users: {} };
    kvCache = { db, at: now };
    return db;
  } catch {
    return kvCache?.db ?? { users: {} };
  }
}

async function save(db: DB) {
  if (!KV_ENABLED) {
    saveToFile(db);
    return;
  }
  kvCache = { db, at: Date.now() };
  try {
    await kvSet(KV_DB_KEY, JSON.stringify(db));
  } catch {
    // خطای گذرا؛ کش حافظه تا درخواست بعدی معتبر است
  }
}

/** رمز امضای توکن‌ها: از env، یا KV ماندگار، یا فایل مخفیِ ساخته‌شده در اولین اجرا */
export async function getSecret(): Promise<string> {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (KV_ENABLED) {
    const existing = await kvGet(KV_SECRET_KEY).catch(() => null);
    if (existing) return existing;
    const secret = crypto.randomBytes(32).toString("hex");
    await kvSet(KV_SECRET_KEY, secret).catch(() => {});
    return secret;
  }
  return fileSecret();
}

export async function getUser(nameLower: string): Promise<Entry | undefined> {
  return (await load()).users[nameLower];
}

export async function setUser(nameLower: string, entry: Entry) {
  const db = await load();
  db.users[nameLower] = entry;
  await save(db);
}

/** زنجیره‌ی فعلی از روی تاریخ‌ها — با تاریخ UTC سرور */
function currentStreak(dates: string[]): number {
  const set = new Set(dates);
  const dayMs = 86400000;
  const today = Math.floor(Date.now() / dayMs);
  let cursor = set.has(new Date(today * dayMs).toISOString().slice(0, 10)) ? 0 : 1;
  let streak = 0;
  while (set.has(new Date((today - cursor) * dayMs).toISOString().slice(0, 10))) {
    streak++;
    cursor++;
  }
  return streak;
}

/**
 * ذخیره‌ی فروشگاه کامل پیشرفت کاربر + محاسبه‌ی امتیاز روی سرور.
 * امتیاز از خودِ پیشرفت حساب می‌شود؛ کلاینت فقط داده را می‌فرستد.
 */
export async function updateProgress(
  nameLower: string,
  progressJson: string
): Promise<Entry | null> {
  const db = await load();
  const user = db.users[nameLower];
  if (!user) return null;

  let score = 0;
  let streak = 0;
  let habitCount = 0;
  try {
    const store = JSON.parse(progressJson) as Record<string, { d?: unknown }>;
    for (const p of Object.values(store)) {
      const dates = Array.isArray(p?.d)
        ? p.d.filter((x): x is string => typeof x === "string")
        : [];
      if (dates.length === 0) continue;
      score += dates.length;
      streak = Math.max(streak, currentStreak(dates));
      habitCount += 1;
    }
  } catch {
    return null;
  }

  user.progress = progressJson;
  user.score = Math.min(score, 1_000_000);
  user.streak = Math.min(streak, 100_000);
  user.habitCount = Math.min(habitCount, 10_000);
  user.updatedAt = Date.now();
  await save(db);
  return user;
}

/** ۵ نفر برتر به ترتیب امتیاز، بعد زنجیره؛ خروجی بدون داده‌ی رمز و پیشرفت */
export async function topEntries(count = 5) {
  const db = await load();
  return Object.values(db.users)
    .sort((a, b) => b.score - a.score || b.streak - a.streak || a.updatedAt - b.updatedAt)
    .slice(0, count)
    .map((e) => ({
      name: e.name,
      score: e.score,
      streak: e.streak,
      habitCount: e.habitCount,
      updatedAt: e.updatedAt,
    }));
}

export async function totalUsers(): Promise<number> {
  return Object.keys((await load()).users).length;
}
