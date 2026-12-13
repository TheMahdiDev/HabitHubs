/**
 * جدول برترین‌ها:
 * GET → فقط ۵ نفر برتر برای همه (بدون نیاز به ورود).
 * امتیاز از پیشرفت واقعی کاربر روی سرور محاسبه می‌شود (endpoint همگام‌سازی
 * پیشرفت در /api/progress است؛ ثبت امتیاز مستقیم حذف شده است).
 */
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { topEntries } from "@/lib/server/store";

/** جدول زنده است؛ با خواندن هدرها رندر هر درخواست اجباری می‌شود */
export async function GET() {
  await headers();
  const top = await topEntries(5);
  return NextResponse.json({ top });
}
