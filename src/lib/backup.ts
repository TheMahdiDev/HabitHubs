"use client";

/**
 * پشتیبان‌گیری و بازیابی پیشرفت عادت‌ها — نسخه‌ی ۲ (سطح‌محور)
 * خروجی: فایل JSON با متادیتا؛ ورودی: فایل نسخه‌ی ۲ یا نسخه‌های قدیمی
 * (نسخه‌ی ۱ با شناسه‌های قدیمی موتور به‌صورت خودکار مهاجرت داده می‌شود)
 */

import { bestStreak, mergeStores, type HabitProgress, type ProgressStore } from "@/lib/progress";
import { TOTAL_HABITS, habitIdFromLegacy } from "@/lib/habit-engine";

const BACKUP_VERSION = 2;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface BackupMeta {
  version: number;
  exportedAt: string;
  habitCount: number;
  totalDays: number;
}

export interface ParsedBackup {
  habits: ProgressStore;
  meta: BackupMeta;
}

export class BackupParseError extends Error {}

/** ساخت رشته‌ی JSON پشتیبان از فروشگاه فعلی */
export function buildBackupJson(store: ProgressStore): string {
  const payload = {
    app: "habithubs",
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    habits: store,
  };
  return JSON.stringify(payload, null, 2);
}

/** اعتبارسنجی و پاک‌سازی یک رکورد عادت؛ فیلدهای سطح‌محور ناقص، با مقدار پیش‌فرض پر می‌شوند */
function sanitizeEntry(raw: unknown): HabitProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const d = Array.isArray(r.d)
    ? [...new Set(r.d.filter((x): x is string => typeof x === "string" && DATE_RE.test(x)))].sort()
    : [];
  if (d.length === 0) return null;
  const s = typeof r.s === "string" && DATE_RE.test(r.s) ? r.s : d[0];
  const b = Math.max(
    typeof r.b === "number" && Number.isFinite(r.b) && r.b >= 0 ? Math.round(r.b) : 0,
    bestStreak(d)
  );
  const lvl =
    typeof r.lvl === "number" && Number.isInteger(r.lvl) && r.lvl >= 0 ? r.lvl : 0;
  const llog = Array.isArray(r.llog)
    ? [...new Set(r.llog.filter((x): x is string => typeof x === "string" && DATE_RE.test(x)))]
    : [];
  const sch = toScheduleTuple(r.sch) ?? [0, 4, 3];
  return { s, d, b, lvl, llog, sch };
}

/** تبدیل مقدار ناشناخته به تاپل برنامه‌ی زمانی معتبر */
function toScheduleTuple(v: unknown): [number, number, number] | null {
  if (!Array.isArray(v) || v.length !== 3) return null;
  if (!v.every((x) => typeof x === "number" && Number.isInteger(x) && x >= 0)) return null;
  return [v[0] as number, v[1] as number, v[2] as number];
}

/**
 * تجزیه و اعتبارسنجی متن پشتیبان.
 * هم قالب کامل (با متادیتا) و هم فروشگاه خام را می‌پذیرد؛ خطاها را با BackupParseError برمی‌گرداند.
 * شناسه‌های عادت‌های فایل‌های قدیمی هم خودکار به شناسه‌های جدید نگاشت می‌شوند.
 */
export function parseBackup(text: string): ParsedBackup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupParseError("فایل، JSON معتبر نیست.");
  }

  let habitsRaw: unknown;
  let exportedAt: string | null = null;
  let version: number | null = null;

  if (data && typeof data === "object" && "habits" in (data as Record<string, unknown>)) {
    const obj = data as Record<string, unknown>;
    habitsRaw = obj.habits;
    version = typeof obj.version === "number" ? obj.version : null;
    exportedAt = typeof obj.exportedAt === "string" ? obj.exportedAt : null;
    if (
      typeof obj.app === "string" &&
      obj.app !== "habithubs" &&
      obj.app !== "habithub" // پذیرش فایل‌های قدیمی از پیش از تغییر نام
    ) {
      throw new BackupParseError("این فایل پشتیبان HabitHubs نیست.");
    }
    if (version !== null && version > BACKUP_VERSION) {
      throw new BackupParseError("نسخه‌ی فایل پشتیبان از نسخه‌ی برنامه جدیدتر است.");
    }
  } else {
    habitsRaw = data; // فروشگاه خام
  }

  if (!habitsRaw || typeof habitsRaw !== "object" || Array.isArray(habitsRaw)) {
    throw new BackupParseError("ساختار فایل پشتیبان معتبر نیست.");
  }

  const habits: ProgressStore = {};
  for (const [id, entry] of Object.entries(habitsRaw as Record<string, unknown>)) {
    if (!/^\d+$/.test(id)) continue;
    const clean = sanitizeEntry(entry);
    if (!clean) continue;
    // شناسه‌های نسخه‌ی قدیمی (بزرگ‌تر از تعداد عادت‌های فعلی) به شناسه‌ی عمل نگاشت می‌شوند
    const key = parseInt(id, 10) > TOTAL_HABITS ? String(habitIdFromLegacy(parseInt(id, 10))) : id;
    const cur = habits[key];
    if (cur) {
      const d = [...new Set([...cur.d, ...clean.d])].sort();
      habits[key] = {
        s: [cur.s, clean.s].sort()[0],
        d,
        b: Math.max(cur.b, clean.b, bestStreak(d)),
        lvl: Math.max(cur.lvl, clean.lvl),
        llog: cur.lvl === clean.lvl ? [...new Set([...cur.llog, ...clean.llog])] : cur.lvl > clean.lvl ? cur.llog : clean.llog,
        sch: cur.sch,
      };
    } else {
      habits[key] = clean;
    }
  }

  if (Object.keys(habits).length === 0) {
    throw new BackupParseError("هیچ رکورد عادت معتبری در فایل پیدا نشد.");
  }

  const habitCount = Object.keys(habits).length;
  const totalDays = Object.values(habits).reduce((sum, p) => sum + p.d.length, 0);

  return {
    habits,
    meta: {
      version: version ?? BACKUP_VERSION,
      exportedAt: exportedAt ?? "",
      habitCount,
      totalDays,
    },
  };
}

/** ادغام یا جایگزینی فروشگاه فعلی با پشتیبان واردشده؛ فروشگاه جدید را برمی‌گرداند */
export function applyBackup(
  backup: ProgressStore,
  mode: "merge" | "replace",
  current: ProgressStore
): ProgressStore {
  if (mode === "replace") return { ...backup };
  return mergeStores(current, backup);
}

/** نام فایل پیشنهادی پشتیبان */
export function backupFileName(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `habithubs-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}
