/**
 * ذخیره‌ساز جدول برترین‌ها — فایل JSON با نوشتن اتمیک و کش در حافظه.
 * برای میزبانی خودپذیر (npm start) طراحی شده؛ در محیط‌های serverless
 * فایل ماندگار نیست و باید با یک پایگاه‌داده جایگزین شود.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "leaderboard.json");
const SECRET_PATH = path.join(DATA_DIR, ".auth-secret");

export interface Entry {
  name: string; // نام نمایشی
  hash: string; // هش رمز عبور (scrypt)
  salt: string;
  score: number; // مجموع روزهای ثبت‌شده
  streak: number; // بهترین زنجیره‌ی فعلی کاربر
  habitCount: number; // تعداد عادت‌های فعال
  updatedAt: number; // آخرین همگام‌سازی (ms)
}

interface DB {
  users: Record<string, Entry>; // کلید: نام به‌صورت حروف کوچک
}

let cache: DB | null = null;

function load(): DB {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as DB;
    if (!cache.users || typeof cache.users !== "object") cache = { users: {} };
  } catch {
    cache = { users: {} };
  }
  return cache!;
}

function save(db: DB) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = path.join(DATA_DIR, `.leaderboard-${crypto.randomBytes(6).toString("hex")}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
}

/** رمز امضای توکن‌ها: از env یا فایل مخفیِ ساخته‌شده در اولین اجرا */
export function getSecret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SECRET_PATH)) {
    fs.writeFileSync(SECRET_PATH, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
  }
  return fs.readFileSync(SECRET_PATH, "utf8").trim();
}

export function getUser(nameLower: string): Entry | undefined {
  return load().users[nameLower];
}

export function setUser(nameLower: string, entry: Entry) {
  const db = load();
  db.users[nameLower] = entry;
  save(db);
}

export function updateScore(nameLower: string, score: number, streak: number, habitCount: number) {
  const db = load();
  const user = db.users[nameLower];
  if (!user) return false;
  user.score = score;
  user.streak = streak;
  user.habitCount = habitCount;
  user.updatedAt = Date.now();
  save(db);
  return true;
}

/** ۵ نفر برتر به ترتیب امتیاز، بعد زنجیره؛ خروجی بدون داده‌ی رمز */
export function topEntries(count = 5) {
  const db = load();
  return Object.values(db.users)
    .sort((a, b) => b.score - a.score || b.streak - a.streak || a.updatedAt - b.updatedAt)
    .slice(0, count)
    .map((e) => ({ name: e.name, score: e.score, streak: e.streak, habitCount: e.habitCount, updatedAt: e.updatedAt }));
}

export function totalUsers(): number {
  return Object.keys(load().users).length;
}
