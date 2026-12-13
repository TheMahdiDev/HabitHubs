/** ورود: فقط نام و رمز عبور */
import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/server/store";
import { isValidName, isValidPassword, verifyPassword, signToken } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  const { name, password } = (body ?? {}) as { name?: unknown; password?: unknown };
  if (!isValidName(name) || !isValidPassword(password)) {
    return NextResponse.json({ error: "نام یا رمز عبور درست نیست." }, { status: 400 });
  }
  const display = name.trim();
  const user = await getUser(display.toLowerCase());
  if (!user || !verifyPassword(password, user.salt, user.hash)) {
    return NextResponse.json({ error: "نام یا رمز عبور درست نیست." }, { status: 401 });
  }
  return NextResponse.json({ token: await signToken(display), name: user.name });
}
