"use client";

/**
 * ذخیره‌سازی پیشرفت عادت‌ها در localStorage
 * ساختار: { [habitId]: { s: تاریخ شروع, d: تاریخ‌های انجام, b: بهترین زنجیره } }
 */

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "habithubs:progress:v1";
// کلید قدیمی از پیش از تغییر نام به HabitHubs؛ یک‌بار مهاجرت می‌شود
// (به‌صورت دو قطعه نوشته شده تا replace های گسترده روی «habithub:progress» این را هم تغییر ندهند)
const LEGACY_STORAGE_KEY = "habithub" + ":progress:v1";

export interface HabitProgress {
  s: string; // تاریخ شروع (YYYY-MM-DD)
  d: string[]; // تاریخ‌های انجام‌شده
  b: number; // بهترین زنجیره
}

export type ProgressStore = Record<string, HabitProgress>;

let cache: ProgressStore | null = null;
const listeners = new Set<() => void>();
const EMPTY_STORE: ProgressStore = {};

function readStore(): ProgressStore {
  if (cache) return cache;
  if (typeof window === "undefined") return {};
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // مهاجرت یک‌باره از کلید قدیمی؛ پیشرفت کاربر حفظ می‌شود
      const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy !== null) {
        window.localStorage.setItem(STORAGE_KEY, legacy);
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        raw = legacy;
      }
    }
    cache = JSON.parse(raw ?? "{}") as ProgressStore;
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

/** اسنپ‌شات فروشگاه پیشرفت برای همگام‌سازی امتیاز (خارج از هوک) */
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
  // اگر امروز انجام نشده، از دیروز شروع کن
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

/** هوک اصلی: وضعیت پیشرفت + عملیات */
export function useProgress() {
  const store = useSyncExternalStore(subscribe, readStore, () => EMPTY_STORE);

  const toggleToday = (habitId: number) => {
    const key = String(habitId);
    const cur = readStore()[key];
    const today = todayStr();
    const dates = cur ? new Set(cur.d) : new Set<string>();
    if (dates.has(today)) dates.delete(today);
    else dates.add(today);
    const arr = [...dates];
    const next: ProgressStore = {
      ...readStore(),
      [key]: {
        s: cur?.s ?? today,
        d: arr,
        b: Math.max(cur?.b ?? 0, bestStreak(arr)),
      },
    };
    writeStore(next);
  };

  const removeHabit = (habitId: number) => {
    const next = { ...readStore() };
    delete next[String(habitId)];
    writeStore(next);
  };

  const clearAll = () => writeStore({});

  /** جایگزینی کامل محتوای فروشگاه؛ برای بازیابی از فایل پشتیبان */
  const overwriteStore = (next: ProgressStore) => writeStore(next);

  return {
    store,
    ready: typeof window !== "undefined" && cache !== null ? true : cache !== null,
    toggleToday,
    removeHabit,
    clearAll,
    overwriteStore,
    getProgress: (habitId: number): HabitProgress | undefined => store[String(habitId)],
  };
}

/** شمارش مجموع روزهای انجام‌شده در کل فروشگاه */
export function totalDoneInStore(store: ProgressStore): number {
  return Object.values(store).reduce((sum, p) => sum + p.d.length, 0);
}
