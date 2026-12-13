"use client";

import { Flame, RotateCcw, Trophy, Check, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useProgress, computeStreak, todayStr } from "@/lib/progress";
import { cn, fa, faNum } from "@/lib/utils";
import type { Habit } from "@/lib/habit-engine";

export function ProgressTracker({ habit }: { habit: Habit }) {
  const { store, toggleToday, removeHabit } = useProgress();
  const progress = store[String(habit.id)];
  const today = todayStr();
  const doneToday = progress?.d.includes(today) ?? false;
  const streak = progress ? computeStreak(progress.d) : 0;
  const total = progress?.d.length ?? 0;
  const best = progress?.b ?? 0;

  // درصد پیشرفت نسبت به بازه چالش
  const days = habit.durationDays;
  const unbounded = days > 1000;
  const pct = unbounded ? Math.min(100, total * 10) : Math.min(100, Math.round((total / days) * 100));

  const onToggle = () => {
    toggleToday(habit.id);
    if (!doneToday) {
      toast.success("آفرین! امروز هم انجامش دادی.", {
        description: `${habit.title} — روز ${fa(total + 1)}`,
      });
    } else {
      toast("ثبت امروز حذف شد.");
    }
  };

  const onReset = () => {
    if (typeof window !== "undefined" && window.confirm("همه پیشرفت این عادت پاک شود؟")) {
      removeHabit(habit.id);
      toast("پیشرفت این عادت پاک شد.");
    }
  };

  return (
    <Card className="border-white/10 bg-card/60">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          <Flame className="size-5 text-orange-400" />
          پیگیری پیشرفت
        </CardTitle>
        {progress && (
          <Button variant="ghost" size="sm" onClick={onReset} className="text-muted-foreground">
            <RotateCcw className="size-3.5" />
            شروع دوباره
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Button
          size="lg"
          onClick={onToggle}
          className={cn(
            "h-14 w-full text-base font-bold",
            doneToday
              ? "bg-emerald-500 text-black hover:bg-emerald-500/90"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          {doneToday ? <Check className="size-5" /> : <Flame className="size-5" />}
          {doneToday ? "امروز انجام شد — دست مریزاد!" : "امروز انجامش دادم"}
        </Button>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-white/10 bg-secondary/40 px-2 py-3">
            <div className="text-xl font-extrabold text-orange-300">{fa(streak)}</div>
            <div className="text-xs text-muted-foreground">زنجیره فعلی</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-secondary/40 px-2 py-3">
            <div className="text-xl font-extrabold text-sky-300">{fa(best)}</div>
            <div className="text-xs text-muted-foreground">بهترین زنجیره</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-secondary/40 px-2 py-3">
            <div className="text-xl font-extrabold text-emerald-300">{fa(total)}</div>
            <div className="text-xs text-muted-foreground">مجموع روزها</div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Trophy className="size-3.5" />
              {unbounded
                ? "این عادت بدون سقف زمانی است"
                : `${fa(total)} از ${fa(days)} روز چالش`}
            </span>
            {progress && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" />
                شروع: {fa(progress.s)}
              </span>
            )}
          </div>
          <Progress value={pct} />
          {!progress && (
            <p className="text-xs leading-6 text-muted-foreground">
              با زدن دکمه بالا، پیشرفتت همین‌جا در مرورگر خودت ذخیره می‌شود؛
              چیزی به سرور ارسال نمی‌شود.
            </p>
          )}
        </div>

        {doneToday && (
          <Badge className="w-fit bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" variant="outline">
            امروز ثبت شد — فردا هم انتظارت را داریم
          </Badge>
        )}
        {streak >= 3 && !unbounded && (
          <p className="text-center text-xs text-orange-300">
            {streak >= 30
              ? "سی روز پیوسته! تو دیگر آدم دیگری هستی."
              : streak >= 7
                ? "یک هفته کامل! عادت در حال جاافتادن است."
                : "زنجیره‌ات گرم است، قطعش نکن!"}
          </p>
        )}
        {total > 0 && days <= 1000 && total >= days && (
          <p className="text-center text-sm font-bold text-emerald-300">
            چالش {faNum(days)} روزه را کامل تمام کردی. افتخار می‌کنیم!
          </p>
        )}
      </CardContent>
    </Card>
  );
}
