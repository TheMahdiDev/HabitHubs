"use client";

/**
 * ذخیره‌سازی پیشرفت عادت‌ها در localStorage — نسخه‌ی ۲ (سطح‌محور)
 * ساختار هر رکورد:
 *   s  تاریخ شروع، d تاریخ‌های انجام‌شده (همه‌ی سطح‌ها)، b بهترین زنجیره،
 *   lvl بالاترین سطح بازشده (ایندکس از صفر)، llog روزهای ثبت‌شده در سطح فعلی،
 *   sch برنامه‌ی زمانی انتخابی [تکرار، ساعت، بازه]
 * سطح بعدی فقط وقتی باز می‌شود که سطح فعلی کامل شود (LEVEL_REQUIRED_DAYS روز).
 * نسخه‌ی قبلی (شناسه‌های قدیمی موتور) یک‌بار به‌صورت خودکار مهاجرت داده می‌شود.
 */

import { useSyncExternalStore } from "react";
import { LEVEL_REQUIRED_DAYS, habitIdFromLegacy } from "@/lib/habit-engine";

const STORAGE_KEY = "habithubs:progress:v2";
const V1_STORAGE_KEY = "habithubs:progress:v1"; // نسخه‌ی سطح‌بندی‌شده با شناسه‌های قدیمی
const V0_STORAGE_KEY = "habithub" + ":progress:v1"; // پیش از تغییر نام به HabitHubs

/** برنامه‌ی زمانی پیش‌فرض: هر روز، صبح‌ها، چالش ۳۰ روزه */
export const DEFAULT_SCHEDULE: [number, number, number] = [0, 4, 3];

export interface HabitProgress {
  s: string; // تاریخ شروع (YYYY-MM-DD)
  d: string[]; // تاریخ‌های انجام‌شده (همه‌ی سطح‌ها)
  b: number; // بهترین زنجیره
  lvl: number; // بالاترین سطح بازشده (ایندکس ۰-محور)
  llog: string[]; // تاریخ‌های ثبت‌شده در سطح فعلی (از وقتی وارد آن شده)
  sch: [number, number, number]; // [تکرار، ساعت، بازه]
}

export type ProgressStore = Record<string, HabitProgress>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** تبدیل مقدار ناشناخته به تاپل برنامه‌ی زمانی معتبر */
function toScheduleTuple(v: unknown): [number, number, number] | null {
  if (!Array.isArray(v) || v.length !== 3) return null;
  if (!v.every((x) => typeof x === "number" && Number.isInteger(x) && x >= 0)) return null;
  return [v[0] as number, v[1] as number, v[2] as number];
}

/** اطمینان از معتبر بودن ساختار یک رکورد؛ فیلدهای ناقص با مقدار پیش‌فرض پر می‌شوند */
function normalizeEntry(raw: unknown): HabitProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const d = Array.isArray(r.d)
    ? [...new Set(r.d.filter((x): x is string => typeof x === "string" && DATE_RE.test(x)))].sort()
    : [];
  const s = typeof r.s === "string" && DATE_RE.test(r.s) ? r.s : (d[0] ?? "");
  const b = Math.max(typeof r.b === "number" && Number.isFinite(r.b) ? Math.round(r.b) : 0);
  const lvl = typeof r.lvl === "number" && Number.isInteger(r.lvl) && r.lvl >= 0 ? r.lvl : 0;
  const llog = Array.isArray(r.llog)
    ? [...new Set(r.llog.filter((x): x is string => typeof x === "string" && DATE_RE.test(x)))]
    : [];
  const sch = toScheduleTuple(r.sch) ?? DEFAULT_SCHEDULE;
  return { s, d, b, lvl, llog, sch };
}

/** ادغام دو رکورد از دو دستگاه؛ روزها جمع می‌شوند و سطح بالاتر می‌ماند */
export function mergeEntry(a: HabitProgress, b: HabitProgress): HabitProgress {
  const d = [...new Set([...a.d, ...b.d])].sort();
  const lvl = Math.max(a.lvl, b.lvl);
  const llog =
    a.lvl === b.lvl
      ? [...new Set([...a.llog, ...b.llog])]
      : a.lvl > b.lvl
        ? [...a.llog]
        : [...b.llog];
  return {
    s: [a.s, b.s].sort()[0],
    d,
    b: Math.max(a.b ?? 0, b.b ?? 0),
    lvl,
    llog,
    sch: a.sch ?? b.sch,
  };
}

/** ادغام دو فروشگاه کامل؛ برای همگام‌سازی بین دستگاه‌ها */
export function mergeStores(base: ProgressStore, incoming: ProgressStore): ProgressStore {
  const next: ProgressStore = { ...base };
  for (const [id, raw] of Object.entries(incoming)) {
    const p = normalizeEntry(raw);
    if (!p || !/^\d+$/.test(id)) continue;
    const cur = next[id];
    next[id] = cur ? mergeEntry(cur, p) : p;
  }
  return next;
}

/** مهاجرت فروشگاه نسخه‌ی قدیمی (شناسه‌های عمل×برنامه) به شناسه‌های جدید */
function migrateLegacyStore(raw: Record<string, unknown>): ProgressStore {
  const migrated: ProgressStore = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (!/^\d+$/.test(id)) continue;
    const clean = normalizeEntry(entry);
    if (!clean || clean.d.length === 0) continue;
    const newId = String(habitIdFromLegacy(parseInt(id, 10)));
    const cur = migrated[newId];
    migrated[newId] = cur ? mergeEntry(cur, clean) : clean;
  }
  // روزهای سطح فعلی با مهاجرت قابل استنتاج نیست؛ سطح ۱ از نو شمرده می‌شود
  for (const p of Object.values(migrated)) {
    p.lvl = 0;
    p.llog = [];
  }
  return migrated;
}

let cache: ProgressStore | null = null;
const listeners = new Set<() => void>();
const EMPTY_STORE: ProgressStore = {};

function readStore(): ProgressStore {
  if (cache) return cache;
  if (typeof window === "undefined") return {};
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // مهاجرت یک‌باره از فروشگاه قدیمی با حفظ کامل روزها
      const v1 = window.localStorage.getItem(V1_STORAGE_KEY);
      const v0 = v1 === null ? window.localStorage.getItem(V0_STORAGE_KEY) : null;
      const legacy = v1 ?? v0;
      if (legacy !== null) {
        try {
          const migrated = migrateLegacyStore(JSON.parse(legacy) as Record<string, unknown>);
          cache = migrated;
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          listeners.forEach((l) => l());
          return cache;
        } catch {
          // داده‌ی قدیمی خراب است؛ نادیده گرفته می‌شود
        }
      }
    }
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const clean: ProgressStore = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (!/^\d+$/.test(id)) continue;
      const c = normalizeEntry(entry);
      if (c) clean[id] = c;
    }
    cache = clean;
  } catch {
    cache = {};
  }
  return cache!;
}

function writeStore(next: ProgressStore) {
  cache = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("habithubs:progress"));
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  const onCustom = () => listener();
  window.addEventListener("storage", onStorage);
  window.addEventListener("habithubs:progress", onCustom);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("habithubs:progress", onCustom);
  };
}

/** اسنپ‌شات فروشگاه پیشرفت (خارج از هوک) */
export function getProgressStore(): ProgressStore {
  return readStore();
}

/** تاریخ امروز به فرمت YYYY-MM-DD در منطقه زمانی محلی */
export function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** تاریخ N روز قبل از امروز */
function daysAgoStr(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** محاسبه زنجیره فعلی: روزهای پیوسته تا امروز (یا دیروز) */
export function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  let streak = 0;
  let cursor = set.has(todayStr()) ? 0 : 1;
  while (set.has(daysAgoStr(cursor))) {
    streak++;
    cursor++;
  }
  return streak;
}

export function bestStreak(dates: string[]): number {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let current = 0;
  let prev: number | null = null;
  for (const ds of sorted) {
    const t = new Date(ds).getTime();
    if (prev !== null && t - prev === 86400000) current++;
    else current = 1;
    best = Math.max(best, current);
    prev = t;
  }
  return best;
}

export interface ToggleResult {
  leveledUpTo: number | null; // اگر سطح کامل شد، ایندکس سطح تازه‌بازشده
}

/** هوک اصلی: وضعیت پیشرفت + عملیات */
export function useProgress() {
  const store = useSyncExternalStore(subscribe, readStore, () => EMPTY_STORE);

  /** ثبت/حذف امروز برای عادت؛ در سطحِ بازشده‌ی فعلی ثبت می‌شود */
  const toggleToday = (habitId: number, levelsCount = 1): ToggleResult => {
    const key = String(habitId);
    const cur = readStore()[key];
    const today = todayStr();
    const dates = cur ? new Set(cur.d) : new Set<string>();
    const hadToday = dates.has(today);
    if (hadToday) dates.delete(today);
    else dates.add(today);
    const arr = [...dates];

    // ثبت سطح فعلی: حذفِ ثبت، فقط از روزهای همین سطح برداشته می‌شود
    const llogSet = new Set(cur?.llog ?? []);
    if (hadToday) llogSet.delete(today);
    else llogSet.add(today);
    let llog = [...llogSet];

    let lvl = cur?.lvl ?? 0;
    let leveledUpTo: number | null = null;
    // کامل شدن سطح → باز شدن سطح بعدی
    while (llog.length >= LEVEL_REQUIRED_DAYS && lvl < levelsCount - 1) {
      lvl += 1;
      leveledUpTo = lvl;
      llog = [];
    }

    const next: ProgressStore = {
      ...readStore(),
      [key]: {
        s: cur?.s ?? today,
        d: arr,
        b: Math.max(cur?.b ?? 0, bestStreak(arr)),
        lvl,
        llog,
        sch: cur?.sch ?? DEFAULT_SCHEDULE,
      },
    };
    writeStore(next);
    return { leveledUpTo };
  };

  /** انتخاب برنامه‌ی زمانی عادت (تکرار/ساعت/بازه) */
  const setSchedule = (habitId: number, sch: [number, number, number]) => {
    const key = String(habitId);
    const cur = readStore()[key];
    writeStore({
      ...readStore(),
      [key]: {
        s: cur?.s ?? todayStr(),
        d: cur?.d ?? [],
        b: cur?.b ?? 0,
        lvl: cur?.lvl ?? 0,
        llog: cur?.llog ?? [],
        sch,
      },
    });
  };

  const removeHabit = (habitId: number) => {
    const next = { ...readStore() };
    delete next[String(habitId)];
    writeStore(next);
  };

  const clearAll = () => writeStore({});

  /** جایگزینی کامل محتوای فروشگاه؛ برای بازیابی پشتیبان و همگام‌سازی */
  const overwriteStore = (next: ProgressStore) => writeStore(next);

  /** ادغام فروشگاهی دیگر (مثلاً از سرور) با فروشگاه فعلی */
  const mergeIntoStore = (other: ProgressStore) =>
    writeStore(mergeStores(readStore(), other));

  return {
    store,
    ready: cache !== null,
    toggleToday,
    setSchedule,
    removeHabit,
    clearAll,
    overwriteStore,
    mergeIntoStore,
    getProgress: (habitId: number): HabitProgress | undefined => store[String(habitId)],
  };
}

/** نسخه‌ی خارج از هوک برای ادغام داده‌ی سرور */
export function applyMergedStore(other: ProgressStore) {
  writeStore(mergeStores(readStore(), other));
}

/** شمارش مجموع روزهای انجام‌شده در کل فروشگاه */
export function totalDoneInStore(store: ProgressStore): number {
  return Object.values(store).reduce((sum, p) => sum + p.d.length, 0);
}
