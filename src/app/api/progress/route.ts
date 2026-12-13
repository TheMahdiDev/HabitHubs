/**
 * همگام‌سازی کامل پیشرفت کاربر بین دستگاه‌ها:
 * GET  → فروشگاه پیشرفت ذخیره‌شده برای کاربر واردشده
 * POST → ذخیره‌ی فروشگاه کلاینت؛ امتیاز/زنجیره روی سرور از خود داده محاسبه می‌شود
 */
import { NextRequest, NextResponse } from "next/server";
import { getUser, updateProgress } from "@/lib/server/store";
import { verifyToken } from "@/lib/server/auth";

const MAX_PROGRESS_BYTES = 256 * 1024; // سقف حجم فروشگاه پیشرفت

function bearerOf(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  return auth?.startsWith("Bearer ") ? auth.slice(7) : null;
}

export async function GET(req: NextRequest) {
  const name = await verifyToken(bearerOf(req));
  if (!name) {
    return NextResponse.json({ error: "ابتدا وارد شو." }, { status: 401 });
  }
  const user = await getUser(name.toLowerCase());
  if (!user) {
    return NextResponse.json({ error: "حساب پیدا نشد." }, { status: 401 });
  }
  if (!user.progress) {
    return NextResponse.json({ store: null });
  }
  try {
    return NextResponse.json({ store: JSON.parse(user.progress) });
  } catch {
    return NextResponse.json({ store: null });
  }
}

export async function POST(req: NextRequest) {
  const name = await verifyToken(bearerOf(req));
  if (!name) {
    return NextResponse.json({ error: "ابتدا وارد شو." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  const raw = (body as { store?: unknown } | null)?.store;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json({ error: "ساختار پیشرفت نامعتبر است." }, { status: 400 });
  }
  const json = JSON.stringify(raw);
  if (json.length > MAX_PROGRESS_BYTES) {
    return NextResponse.json({ error: "حجم پیشرفت بیش از حد مجاز است." }, { status: 413 });
  }

  const updated = await updateProgress(name.toLowerCase(), json);
  if (!updated) {
    return NextResponse.json({ error: "حساب پیدا نشد؛ دوباره وارد شو." }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
