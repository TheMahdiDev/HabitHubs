"use client";

/**
 * حساب کاربری ساده (نام + رمز عبور) و همگام‌سازی امتیاز جدول برترین‌ها.
 * توکن در localStorage می‌ماند و امتیاز پس از هر تغییر پیشرفت به سرور فرستاده می‌شود.
 */

import { useSyncExternalStore } from "react";
import { computeStreak, getProgressStore } from "@/lib/progress";

export interface AuthState {
  token: string;
  name: string;
}

const AUTH_KEY = "habithubs:auth:v1";

let cache: AuthState | null | undefined; // undefined = هنوز خوانده نشده
const listeners = new Set<() => void>();

function readAuth(): AuthState | null {
  if (cache !== undefined) return cache;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    cache = raw ? (JSON.parse(raw) as AuthState) : null;
  } catch {
    cache = null;
  }
  return cache;
}

function writeAuth(next: AuthState | null) {
  cache = next;
  if (typeof window !== "undefined") {
    if (next) window.localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(AUTH_KEY);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** هوک وضعیت ورود */
export function useAuth(): AuthState | null {
  return useSyncExternalStore(subscribe, readAuth, () => null);
}

export function getAuth(): AuthState | null {
  return readAuth();
}

export function logout() {
  writeAuth(null);
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

/** ثبت‌نام با نام و رمز عبور */
export async function register(name: string, password: string): Promise<AuthResult> {
  try {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password }),
    });
    const data = (await res.json().catch(() => ({}))) as { token?: string; name?: string; error?: string };
    if (!res.ok || !data.token) return { ok: false, error: data.error ?? "ثبت‌نام ممکن نشد." };
    writeAuth({ token: data.token, name: data.name ?? name });
    void syncScore();
    return { ok: true };
  } catch {
    return { ok: false, error: "ارتباط با سرور برقرار نشد." };
  }
}

/** ورود با نام و رمز عبور */
export async function login(name: string, password: string): Promise<AuthResult> {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password }),
    });
    const data = (await res.json().catch(() => ({}))) as { token?: string; name?: string; error?: string };
    if (!res.ok || !data.token) return { ok: false, error: data.error ?? "ورود ممکن نشد." };
    writeAuth({ token: data.token, name: data.name ?? name });
    void syncScore();
    return { ok: true };
  } catch {
    return { ok: false, error: "ارتباط با سرور برقرار نشد." };
  }
}

/** محاسبه‌ی امتیاز از فروشگاه پیشرفت: مجموع روزها، بهترین زنجیره‌ی فعلی، تعداد عادت */
function computeTotals() {
  const store = getProgressStore();
  let score = 0;
  let streak = 0;
  let habitCount = 0;
  for (const key of Object.keys(store)) {
    const p = store[key];
    if (!p || p.d.length === 0) continue;
    score += p.d.length;
    streak = Math.max(streak, computeStreak(p.d));
    habitCount++;
  }
  return { score, streak, habitCount };
}

let syncing = false;
let pending = false;

/** ارسال امتیاز به سرور؛ فقط وقتی کاربر وارد شده است */
export async function syncScore(): Promise<void> {
  const auth = getAuth();
  if (!auth) return;
  if (syncing) {
    pending = true;
    return;
  }
  syncing = true;
  try {
    const totals = computeTotals();
    const res = await fetch("/api/leaderboard", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify(totals),
    });
    if (res.status === 401) {
      // حساب روی سرور نیست (مثلاً بازنشانی داده)؛ ورود را پاک کن تا دوباره وارد شود
      writeAuth(null);
    }
  } catch {
    // آفلاین؛ دفعه‌ی بعد همگام می‌شود
  } finally {
    syncing = false;
    if (pending) {
      pending = false;
      setTimeout(() => void syncScore(), 400);
    }
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

/** همگام‌سازی با تأخیر برای رویدادهای پیاپی */
export function scheduleSync() {
  if (!getAuth()) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => void syncScore(), 1500);
}

// هر تغییر پیشرفت → همگام‌سازی؛ و یک همگام‌سازی اولیه در هر باز شدن سایت
if (typeof window !== "undefined") {
  window.addEventListener("habithubs:progress", scheduleSync);
  setTimeout(() => void syncScore(), 3000);
}
