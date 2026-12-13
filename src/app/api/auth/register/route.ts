/** ثبت‌نام: فقط نام و رمز عبور */
import { NextRequest, NextResponse } from "next/server";
import { getUser, setUser } from "@/lib/server/store";
import { isValidName, isValidPassword, signToken, hashPassword } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  const { name, password } = (body ?? {}) as { name?: unknown; password?: unknown };
  if (!isValidName(name)) {
    return NextResponse.json(
      { error: "نام باید ۲ تا ۲۴ کاراکتر باشد (حرف، عدد، فاصله، نقطه یا خط تیره)." },
      { status: 400 }
    );
  }
  if (!isValidPassword(password)) {
    return NextResponse.json({ error: "رمز عبور باید حداقل ۴ کاراکتر باشد." }, { status: 400 });
  }
  const display = name.trim();
  const lower = display.toLowerCase();
  if (await getUser(lower)) {
    return NextResponse.json(
      { error: "این نام قبلاً ثبت شده؛ وارد شو یا نام دیگری انتخاب کن." },
      { status: 409 }
    );
  }
  const { salt, hash } = hashPassword(password);
  await setUser(lower, {
    name: display,
    salt,
    hash,
    score: 0,
    streak: 0,
    habitCount: 0,
    updatedAt: Date.now(),
  });
  return NextResponse.json({ token: await signToken(display), name: display });
}
