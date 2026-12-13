"use client";

/**
 * پنل پیگیری عادت — سطح‌بندی قفل‌شده + انتخاب برنامه‌ی زمانی:
 *  • سطح‌ها به‌ترتیب نمایش داده می‌شوند؛ سطح‌های بالاتر از سطحِ بازشده‌ی کاربر
 *    قفل‌اند و تا سطح قبلی کامل نشود (۲۱ روز ثبت‌شده) باز نمی‌شوند.
 *  • برنامه‌ی زمانی (تکرار، ساعت، بازه‌ی چالش) انتخاب کاربر است و ذخیره می‌شود.
 */

import { Check, ChevronRight, Clock, Flame, Hourglass, Lock, RotateCcw, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { LEVEL_REQUIRED_DAYS, type Habit } from "@/lib/habit-engine";
import { DURATIONS, FREQUENCIES, TIMES } from "@/lib/habit-data";
import { useProgress, computeStreak, DEFAULT_SCHEDULE, todayStr } from "@/lib/progress";
import { cn, fa, faNum } from "@/lib/utils";

const LEVEL_STYLES = [
  "",
  "bg-green-500/15 text-green-300 border-green-500/30",
  "bg-sky-500/15 text-sky-300 border-sky-500/30",
  "bg-amber-500/15 text-amber-300 border-amber-500/30",
  "bg-rose-500/15 text-rose-300 border-rose-500/30",
];

const selectClass =
  "h-9 w-full rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-foreground outline-none focus:border-primary/60";

export function ProgressTracker({ habit }: { habit: Habit }) {
  const { store, toggleToday, setSchedule, removeHabit } = useProgress();
  const progress = store[String(habit.id)];
  const today = todayStr();
  const doneToday = progress?.d.includes(today) ?? false;
  const streak = progress ? computeStreak(progress.d) : 0;
  const total = progress?.d.length ?? 0;
  const best = progress?.b ?? 0;
  const lvl = progress?.lvl ?? 0; // بالاترین سطح بازشده
  const llog = progress?.llog.length ?? 0; // روزهای ثبت‌شده در سطح فعلی

  const sch = progress?.sch ?? DEFAULT_SCHEDULE;
  const challengeDays = DURATIONS[sch[2]]?.d ?? 30;
  const unbounded = challengeDays > 1000;

  // پیشرفت سطح فعلی تا باز شدن سطح بعدی
  const isLastLevel = lvl >= habit.levels.length - 1;
  const levelPct = isLastLevel
    ? 100
    : Math.min(100, Math.round((llog / LEVEL_REQUIRED_DAYS) * 100));

  const onToggle = () => {
    const res = toggleToday(habit.id, habit.levels.length);
    if (!doneToday) {
      toast.success("آفرین! امروز هم انجامش دادی.", {
        description: `${habit.title} — روز ${fa(total + 1)}`,
      });
      if (res.leveledUpTo !== null) {
        const next = habit.levels[res.leveledUpTo];
        toast.success(`سطح ${faNum(res.leveledUpTo + 1)} باز شد!`, {
          description: `حالا «${next.title}» با توست؛ ${fa(LEVEL_REQUIRED_DAYS)} روزِ سطح قبلی را کامل کردی.`,
        });
      }
    } else {
      toast("ثبت امروز حذف شد.");
    }
  };

  const onScheduleChange = (idx: 0 | 1 | 2, value: string) => {
    const next: [number, number, number] = [sch[0], sch[1], sch[2]];
    next[idx] = parseInt(value, 10) || 0;
    setSchedule(habit.id, next);
    toast("برنامه‌ی زمانی عادت به‌روز شد.");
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
      <CardContent className="flex flex-col gap-5">
        {/* سطح‌ها — از آسان به سخت؛ سطح بعدی تا کامل شدن سطح فعلی قفل است */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ChevronRight className="size-3.5" />
              سطح‌ها ({faNum(habit.levels.length)} سطح) — برای باز شدن هر سطح، {fa(LEVEL_REQUIRED_DAYS)} روز سطح قبل باید کامل شود
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {habit.levels.map((l, i) => {
              const locked = i > lvl;
              const current = i === lvl;
              const passed = i < lvl;
              return (
                <span
                  key={i}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs",
                    locked
                      ? "border-white/10 bg-white/5 text-muted-foreground/50"
                      : LEVEL_STYLES[l.difficulty.level]
                  )}
                  title={
                    locked
                      ? `قفل — پس از کامل شدن سطح ${faNum(i)} باز می‌شود`
                      : l.difficulty.label
                  }
                >
                  {locked ? (
                    <Lock className="size-3" />
                  ) : passed ? (
                    <Check className="size-3 text-emerald-300" />
                  ) : null}
                  <span className="font-bold">{l.measure}</span>
                  <span className="opacity-70">سطح {faNum(i + 1)}</span>
                  {current && (
                    <Badge variant="outline" className="h-4 border-primary/40 px-1 text-[9px] text-primary">
                      فعلی
                    </Badge>
                  )}
                </span>
              );
            })}
          </div>
          {!isLastLevel && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {fa(llog)} از {fa(LEVEL_REQUIRED_DAYS)} روزِ سطح {faNum(lvl + 1)} تا باز شدن سطح {faNum(lvl + 2)}
                </span>
                <span className="text-[10px]">{faNum(levelPct)}٪</span>
              </div>
              <Progress value={levelPct} />
            </div>
          )}
          {isLastLevel && progress && (
            <p className="text-xs font-bold text-emerald-300">
              بالاترین سطح این عادت («{habit.levels[lvl].measure}») با توست؛ ادامه بده و حفظش کن!
            </p>
          )}
          {!progress && (
            <p className="text-xs leading-6 text-muted-foreground">
              با اولین ثبتِ امروز، سطح ۱ («{habit.levels[0].measure}») برایت فعال می‌شود.
            </p>
          )}
        </div>

        {/* برنامه‌ی زمانی — انتخاب کاربر */}
        <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-secondary/30 px-3 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5" />
            برنامه‌ی زمانی این عادت (به انتخاب خودت):
          </span>
          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="تکرار"
              className={selectClass}
              value={sch[0]}
              onChange={(e) => onScheduleChange(0, e.target.value)}
            >
              {FREQUENCIES.map((f, i) => (
                <option key={i} value={i}>
                  {f.t}
                </option>
              ))}
            </select>
            <select
              aria-label="زمان"
              className={selectClass}
              value={sch[1]}
              onChange={(e) => onScheduleChange(1, e.target.value)}
            >
              {TIMES.map((t, i) => (
                <option key={i} value={i}>
                  {t}
                </option>
              ))}
            </select>
            <select
              aria-label="بازه"
              className={selectClass}
              value={sch[2]}
              onChange={(e) => onScheduleChange(2, e.target.value)}
            >
              {DURATIONS.map((d, i) => (
                <option key={i} value={i}>
                  {d.t}
                </option>
              ))}
            </select>
          </div>
        </div>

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

        {/* پیشرفت چالش با بازه‌ی انتخابی */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Hourglass className="size-3.5" />
              {unbounded
                ? "این چالش بدون سقف زمانی است"
                : `${fa(total)} از ${fa(challengeDays)} روز چالش «${DURATIONS[sch[2]]?.t ?? ""}»`}
            </span>
            {progress && (
              <span className="inline-flex items-center gap-1">
                <Trophy className="size-3.5" />
                شروع: {fa(progress.s)}
              </span>
            )}
          </div>
          {!unbounded && <Progress value={Math.min(100, Math.round((total / challengeDays) * 100))} />}
        </div>

        <p className="text-xs leading-6 text-muted-foreground">
          پیشرفتت همین‌جا در مرورگر ذخیره می‌شود؛ با ورود به حساب (فقط نام و رمز عبور) روی
          همه‌ی دستگاه‌هایت همگام می‌شود و امتیازت در جدول برترین‌ها ثبت می‌گردد.
        </p>

        {streak >= 3 && (
          <p className="text-center text-xs text-orange-300">
            {streak >= 30
              ? "سی روز پیوسته! تو دیگر آدم دیگری هستی."
              : streak >= 7
                ? "یک هفته کامل! عادت در حال جاافتادن است."
                : "زنجیره‌ات گرم است، قطعش نکن!"}
          </p>
        )}
        {total > 0 && !unbounded && total >= challengeDays && (
          <p className="text-center text-sm font-bold text-emerald-300">
            چالش {faNum(challengeDays)} روزه را کامل تمام کردی. افتخار می‌کنیم!
          </p>
        )}
      </CardContent>
    </Card>
  );
}
