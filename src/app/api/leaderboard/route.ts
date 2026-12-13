/**
 * جدول برترین‌ها:
 * GET  → ۵ نفر برتر برای همه (بدون نیاز به ورود)
 * POST → همگام‌سازی امتیاز کاربر واردشده (با توکن)
 */
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { topEntries, totalUsers, updateScore } from "@/lib/server/store";
import { verifyToken } from "@/lib/server/auth";

/** جدول زنده است؛ با خواندن هدرها رندر هر درخواست اجباری می‌شود */
export async function GET() {
  await headers();
  return NextResponse.json({ top: topEntries(5), total: totalUsers() });
}

function clampInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const n = Math.round(value);
  if (n < min || n > max) return null;
  return n;
}

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  const name = verifyToken(token);
  if (!name) {
    return NextResponse.json({ error: "ابتدا وارد شو." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  const { score, streak, habitCount } = (body ?? {}) as {
    score?: unknown;
    streak?: unknown;
    habitCount?: unknown;
  };
  const s = clampInt(score, 0, 1_000_000);
  const st = clampInt(streak, 0, 100_000);
  const hc = clampInt(habitCount, 0, 10_000);
  if (s === null || st === null || hc === null) {
    return NextResponse.json({ error: "مقادیر امتیاز نامعتبر است." }, { status: 400 });
  }

  const ok = updateScore(name.toLowerCase(), s, st, hc);
  if (!ok) {
    // توکن معتبر است ولی کاربر در داده‌ی فعلی نیست (مثلاً بازنشانی سرور)
    return NextResponse.json({ error: "حساب پیدا نشد؛ دوباره ثبت‌نام کن." }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
