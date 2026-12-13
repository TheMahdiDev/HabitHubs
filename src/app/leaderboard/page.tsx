"use client";

/**
 * جدول برترین‌ها — عمومی و بدون نیاز به ورود.
 * امتیاز = مجموع روزهای ثبت‌شده در همه‌ی عادت‌ها.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, Crown, Flame, Loader2, RefreshCcw, Trophy, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AuthMenu } from "@/components/habithubs/auth-menu";
import { useAuth } from "@/lib/account";
import { getProgressStore, computeStreak } from "@/lib/progress";
import { cn, fa, faNum } from "@/lib/utils";

interface Row {
  name: string;
  score: number;
  streak: number;
  habitCount: number;
  updatedAt: number;
}

const RANK_STYLES = [
  "text-amber-300 border-amber-500/40 bg-amber-500/10",
  "text-slate-200 border-slate-400/40 bg-slate-400/10",
  "text-orange-400 border-orange-500/40 bg-orange-500/10",
];

export default function LeaderboardPage() {
  const [top, setTop] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const auth = useAuth();

  const loadBoard = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      const data = (await res.json()) as { top: Row[]; total: number };
      setTop(data.top ?? []);
      setTotal(data.total ?? 0);
    } catch {
      // خطای شبکه؛ داده‌ی قبلی می‌ماند
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // بارگیری اولیه با setTimeout تا setState مستقیم در بدنه‌ی افکت نباشد
    const boot = setTimeout(() => void loadBoard(), 0);
    const timer = setInterval(() => void loadBoard(), 30_000);
    return () => {
      clearTimeout(boot);
      clearInterval(timer);
    };
  }, [loadBoard]);

  // امتیاز فعلی کاربر (سمت کلاینت؛ خودکار همگام می‌شود)
  const mine = (() => {
    if (!auth) return null;
    const store = getProgressStore();
    let score = 0;
    let streak = 0;
    for (const key of Object.keys(store)) {
      const p = store[key];
      if (!p || p.d.length === 0) continue;
      score += p.d.length;
      streak = Math.max(streak, computeStreak(p.d));
    }
    return { score, streak };
  })();

  const rankIcon = (i: number) => {
    if (i === 0) return <Crown className="size-5" />;
    if (i === 1 || i === 2) return <Award className="size-5" />;
    return <span className="text-sm font-black">{faNum(i + 1)}</span>;
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      {/* سربرگ */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
            <Trophy className="size-7 text-amber-300" />
            برترین‌ها
          </h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            پنج نفر برتر به‌طور عمومی برای همه دیده می‌شود؛ امتیاز یعنی مجموع روزهایی که
            عادت‌هایت را انجام داده‌ای.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadBoard()} className="gap-2">
            <RefreshCcw className="size-4" />
            تازه‌سازی
          </Button>
          <AuthMenu />
        </div>
      </div>

      {/* امتیاز من */}
      {auth && mine && (
        <Card className="mb-4 gap-0 border-primary/30 bg-primary/5 py-4">
          <CardContent className="flex items-center justify-between px-5">
            <span className="flex items-center gap-2 text-sm font-bold">
              <UserRound className="size-4 text-primary" />
              امتیاز فعلی تو ({auth.name})
            </span>
            <span className="text-sm text-muted-foreground">
              {fa(mine.score)} روز · زنجیره {fa(mine.streak)} · خودکار همگام می‌شود
            </span>
          </CardContent>
        </Card>
      )}

      {/* جدول */}
      <Card className="gap-0 border-white/10 bg-card/60 py-2">
        <CardContent className="flex flex-col gap-1 px-3">
          {loading && top === null ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              در حال گرفتن جدول…
            </div>
          ) : !top || top.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <Trophy className="size-8 text-muted-foreground/50" />
              <p className="text-sm leading-7 text-muted-foreground">
                هنوز کسی در جدول نیست. <strong className="text-foreground">اولین نفر تو باش!</strong>
                <br />
                از دکمه‌ی «ورود» بالا با نام و رمز عبور حساب بساز؛ پیشرفتت خودکار ثبت می‌شود.
              </p>
            </div>
          ) : (
            top.map((row, i) => (
              <div
                key={row.name}
                className={cn(
                  "flex items-center gap-3 rounded-xl border border-transparent px-3 py-3",
                  i < 3 && RANK_STYLES[i],
                  i >= 3 && "hover:bg-secondary/30"
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full border",
                    i < 3 ? RANK_STYLES[i] : "border-white/10 bg-white/5 text-muted-foreground"
                  )}
                >
                  {rankIcon(i)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{row.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {faNum(row.habitCount)} عادت فعال
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-4 text-sm font-bold">
                  <span className="inline-flex items-center gap-1 text-emerald-300" title="مجموع روزها">
                    <Flame className="size-4" />
                    {faNum(row.score)} روز
                  </span>
                  <span className="inline-flex items-center gap-1 text-orange-300" title="بهترین زنجیره‌ی فعلی">
                    <Trophy className="size-4" />
                    {faNum(row.streak)}
                  </span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <p className="mt-4 text-center text-xs leading-6 text-muted-foreground">
        جدول هر ۳۰ ثانیه خودش تازه می‌شود. پیشرفت روزهایت همچنان فقط در مرورگر خودت ذخیره می‌شود؛
        فقط خلاصه‌ی امتیاز (نام، مجموع روزها و زنجیره) برای جدول فرستاده می‌شود.
        {" "}
        <Link href="/my-habits" className="text-primary hover:underline">
          عادت‌های من
        </Link>
      </p>
      {total > 0 && (
        <p className="mt-1 text-center text-xs text-muted-foreground/70">
          {faNum(total)} نفر در جدول ثبت‌نام کرده‌اند.
        </p>
      )}
    </div>
  );
}
