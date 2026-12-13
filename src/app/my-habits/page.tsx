"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CalendarCheck, ChevronLeft, Flame, Layers, Trash2, Trophy } from "lucide-react";
import { getHabit, TOTAL_HABITS, LEVEL_REQUIRED_DAYS } from "@/lib/habit-engine";
import { DURATIONS } from "@/lib/habit-data";
import { useProgress, computeStreak, todayStr, DEFAULT_SCHEDULE } from "@/lib/progress";
import { CategoryIcon, categoryColor } from "@/components/habithubs/category-icon";
import { BackupControls } from "@/components/habithubs/backup-controls";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn, fa, faNum } from "@/lib/utils";

/** بدون رویداد؛ تاریخ در طول یک نشست تغییر نمی‌کند */
const noopSubscribe = () => () => {};

export default function MyHabitsPage() {
  const { store, toggleToday, removeHabit, clearAll } = useProgress();
  // تاریخ امروز فقط سمت کلاینت خوانده می‌شود (سازگار با prerender و بدون setState در اثر)
  const today = useSyncExternalStore(noopSubscribe, todayStr, () => "");

  const entries = Object.entries(store)
    .map(([id, p]) => ({ habit: getHabit(parseInt(id, 10)), progress: p }))
    .filter((e) => e.habit && e.progress.d.length > 0)
    .sort((a, b) => b.progress.d.length - a.progress.d.length);

  const totalDays = entries.reduce((s, e) => s + e.progress.d.length, 0);
  const bestOverall = entries.reduce((m, e) => Math.max(m, e.progress.b), 0);
  const doneTodayCount = entries.filter((e) => e.progress.d.includes(today)).length;

  const onClearAll = () => {
    if (typeof window !== "undefined" && window.confirm("همه پیشرفت‌ها پاک شود؟ این کار برگشت‌پذیر نیست.")) {
      clearAll();
      toast("همه پیشرفت‌ها پاک شد.");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">عادت‌های من</h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            با ورود به حساب، پیشرفتت روی همه‌ی دستگاه‌هایت همگام می‌شود؛ بدون حساب فقط در همین
            مرورگر می‌ماند. با «خروجی گرفتن» هم می‌توانی ازش فایل پشتیبان نگه داری.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BackupControls />
          {entries.length > 0 && (
            <Button variant="outline" size="sm" onClick={onClearAll} className="text-muted-foreground">
              <Trash2 className="size-4" />
              پاک کردن همه
            </Button>
          )}
        </div>
      </div>

      {entries.length === 0 ? (
        <Card className="border-dashed border-white/15 bg-card/30">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Flame className="size-7" />
            </span>
            <h2 className="text-lg font-bold">هنوز عادتی شروع نکردی</h2>
            <p className="max-w-md text-sm leading-7 text-muted-foreground">
              یک عادت پیدا کن و دکمه «انجامش دادم» را بزن؛ از سطح ۱ شروع می‌کنی و با کامل شدن
              هر سطح، سطح بعدی باز می‌شود. {faNum(TOTAL_HABITS)} عادت منتظر توست.
            </p>
            <div className="flex gap-3">
              <Button asChild>
                <Link href="/habits">
                  کاوش عادت‌ها
                  <ChevronLeft className="size-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* خلاصه وضعیت */}
          <div className="mb-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-white/10 bg-secondary/40 px-2 py-3">
              <div className="text-xl font-extrabold text-emerald-300">{fa(entries.length)}</div>
              <div className="text-xs text-muted-foreground">عادت فعال</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-secondary/40 px-2 py-3">
              <div className="text-xl font-extrabold text-sky-300">{fa(totalDays)}</div>
              <div className="text-xs text-muted-foreground">مجموع روزها</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-secondary/40 px-2 py-3">
              <div className="text-xl font-extrabold text-orange-300">{fa(bestOverall)}</div>
              <div className="text-xs text-muted-foreground">بهترین زنجیره</div>
            </div>
          </div>

          {doneTodayCount > 0 && (
            <p className="mb-4 text-center text-sm text-emerald-300">
              امروز {fa(doneTodayCount)} عادت را انجام دادی؛ ادامه بده!
            </p>
          )}

          {/* فهرست عادت‌ها */}
          <div className="flex flex-col gap-4">
            {entries.map(({ habit, progress }) => {
              const color = categoryColor(habit.category.color);
              const doneToday = progress.d.includes(today);
              const streak = computeStreak(progress.d);
              const lvl = Math.min(progress.lvl, habit.levels.length - 1);
              const level = habit.levels[lvl];
              const isLast = lvl >= habit.levels.length - 1;
              const levelPct = isLast
                ? 100
                : Math.min(100, Math.round((progress.llog.length / LEVEL_REQUIRED_DAYS) * 100));
              const challengeDays = DURATIONS[progress.sch?.[2] ?? DEFAULT_SCHEDULE[2]]?.d ?? 30;
              const unbounded = challengeDays > 1000;
              const challengePct = unbounded
                ? Math.min(100, progress.d.length * 10)
                : Math.min(100, Math.round((progress.d.length / challengeDays) * 100));

              return (
                <Card key={habit.id} className="gap-0 border-white/10 bg-card/60 py-5">
                  <CardContent className="flex flex-col gap-3 px-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border", color.chip)}>
                          <CategoryIcon icon={habit.category.icon} className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/habit/${habit.id}`}
                            className="block truncate font-bold leading-7 hover:text-primary"
                          >
                            {habit.title}
                          </Link>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Layers className="size-3 text-violet-300" />
                              سطح {faNum(lvl + 1)} از {faNum(habit.levels.length)}: {level.measure}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Flame className="size-3 text-orange-400" />
                              زنجیره: {fa(streak)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Trophy className="size-3 text-sky-400" />
                              رکورد: {fa(progress.b)}
                            </span>
                            <span className="font-mono" dir="ltr">
                              #{faNum(habit.id)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            const res = toggleToday(habit.id, habit.levels.length);
                            if (res.leveledUpTo !== null) {
                              toast.success(`سطح ${faNum(res.leveledUpTo + 1)} «${habit.title}» باز شد!`);
                            }
                          }}
                          className={cn(
                            "gap-1.5",
                            doneToday && "bg-emerald-500 text-black hover:bg-emerald-500/90"
                          )}
                        >
                          <CalendarCheck className="size-4" />
                          {doneToday ? "انجام شد" : "انجامش دادم"}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-muted-foreground"
                          onClick={() => {
                            removeHabit(habit.id);
                            toast("این عادت از فهرست حذف شد.");
                          }}
                          aria-label="حذف"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Progress value={levelPct} />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          {isLast
                            ? `بالاترین سطح («${level.measure}») — تا کنون ${fa(progress.llog.length)} روز در این سطح`
                            : `${fa(progress.llog.length)} از ${fa(LEVEL_REQUIRED_DAYS)} روزِ سطح ${faNum(lvl + 1)} تا سطح ${faNum(lvl + 2)}`}
                        </span>
                        <Badge variant="outline" className="border-white/10 text-[10px] text-muted-foreground">
                          {level.difficulty.label}
                        </Badge>
                      </div>
                    </div>

                    {!unbounded && (
                      <div className="flex flex-col gap-1.5">
                        <Progress value={challengePct} />
                        <span className="text-xs text-muted-foreground">
                          {fa(progress.d.length)} از {fa(challengeDays)} روز چالش کامل شده
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
