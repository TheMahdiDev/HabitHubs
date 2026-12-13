"use client";

/**
 * حساب کاربری ساده (نام + رمز عبور) و همگام‌سازی کامل پیشرفت بین دستگاه‌ها.
 * توکن در localStorage می‌ماند؛ پس از هر تغییر پیشرفت، کل فروشگاه به سرور
 * فرستاده می‌شود و هنگام ورود یا باز شدن سایت، پیشرفت ذخیره‌شده‌ی سرور
 * با پیشرفت همین مرورگر ادغام می‌شود تا عادت‌ها روی همه‌ی دستگاه‌ها باشند.
 */

import { useSyncExternalStore } from "react";
import { applyMergedStore, getProgressStore, type ProgressStore } from "@/lib/progress";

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

/** دریافت پیشرفت ذخیره‌شده‌ی سرور و ادغام با مرورگر فعلی */
export async function pullRemoteProgress(): Promise<ProgressStore | null> {
  const auth = getAuth();
  if (!auth) return null;
  try {
    const res = await fetch("/api/progress", {
      headers: { Authorization: `Bearer ${auth.token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      if (res.status === 401) writeAuth(null);
      return null;
    }
    const data = (await res.json()) as { store?: ProgressStore | null };
    if (data.store && typeof data.store === "object") {
      applyMergedStore(data.store); // ادغام، رویداد همگام‌سازی را هم رها می‌کند
      return data.store;
    }
    return null;
  } catch {
    return null;
  }
}

async function authRequest(path: string, name: string, password: string): Promise<AuthResult> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      name?: string;
      error?: string;
    };
    if (!res.ok || !data.token) return { ok: false, error: data.error ?? "انجام نشد." };
    writeAuth({ token: data.token, name: data.name ?? name });
    // اول پیشرفت سرور را بیاور و ادغام کن، بعد فروشگاه کامل را بفرست
    await pullRemoteProgress();
    await pushProgress();
    return { ok: true };
  } catch {
    return { ok: false, error: "ارتباط با سرور برقرار نشد." };
  }
}

/** ثبت‌نام با نام و رمز عبور */
export async function register(name: string, password: string): Promise<AuthResult> {
  const res = await authRequest("/api/auth/register", name, password);
  return res.ok ? res : { ...res, error: res.error === "انجام نشد." ? "ثبت‌نام ممکن نشد." : res.error };
}

/** ورود با نام و رمز عبور */
export async function login(name: string, password: string): Promise<AuthResult> {
  const res = await authRequest("/api/auth/login", name, password);
  return res.ok ? res : { ...res, error: res.error === "انجام نشد." ? "ورود ممکن نشد." : res.error };
}

let syncing = false;
let pending = false;

/** ارسال فروشگاه کامل پیشرفت به سرور؛ فقط وقتی کاربر وارد شده است */
export async function pushProgress(): Promise<void> {
  const auth = getAuth();
  if (!auth) return;
  if (syncing) {
    pending = true;
    return;
  }
  syncing = true;
  try {
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ store: getProgressStore() }),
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
      setTimeout(() => void pushProgress(), 400);
    }
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

/** همگام‌سازی با تأخیر برای رویدادهای پیاپی */
export function scheduleSync() {
  if (!getAuth()) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => void pushProgress(), 1500);
}

let pulled = false;

// هر تغییر پیشرفت → ارسال به سرور؛ و در هر باز شدن سایت یک‌بار پیشرفت سرور کشیده می‌شود
if (typeof window !== "undefined") {
  window.addEventListener("habithubs:progress", scheduleSync);
  setTimeout(() => {
    if (getAuth() && !pulled) {
      pulled = true;
      void pullRemoteProgress();
    }
  }, 1500);
}
