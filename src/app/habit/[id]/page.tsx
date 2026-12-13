import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, ChevronLeft, Info, Layers, Hash, Quote } from "lucide-react";
import { TOTAL_HABITS, getHabit, getLevel, similarHabits } from "@/lib/habit-engine";
import { HabitCard } from "@/components/habithubs/habit-card";
import { RandomHabitButton } from "@/components/habithubs/random-habit-button";
import { ProgressTracker } from "@/components/habithubs/progress-tracker";
import { ShareButtons } from "@/components/habithubs/share-buttons";
import { ShareImageDialog } from "@/components/habithubs/share-image-dialog";
import { CategoryIcon, categoryColor } from "@/components/habithubs/category-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { faNum } from "@/lib/utils";

// این مسیر بر اساس params رندر می‌شود؛ اجازه رندر مسدودکننده می‌دهیم
export const instant = false;

function parseId(raw: string): number {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n) || n < 1 || n > TOTAL_HABITS) return 0;
  return n;
}

/** پارس پارامتر سطح؛ نامعتبر → سطح ۱ (آسان‌ترین) */
function parseLvl(raw: string | undefined, maxLevels: number): number {
  const n = parseInt(raw ?? "", 10);
  if (Number.isNaN(n) || n < 0 || n >= maxLevels) return 0;
  return n;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lvl?: string }>;
}): Promise<Metadata> {
  const [{ id: rawId }, sp] = await Promise.all([params, searchParams]);
  const id = parseId(rawId);
  if (id === 0) return { title: "عادت پیدا نشد" };
  const habit = getHabit(id);
  const level = getLevel(habit, parseLvl(sp.lvl, habit.levels.length));
  return {
    title: `${level.title} — عادت شماره ${faNum(habit.id)}`,
    description: `${habit.summary} ${habit.benefit}`,
    openGraph: {
      title: `${level.title} | HabitHubs`,
      description: habit.summary,
      type: "website",
    },
  };
}

export default async function HabitPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lvl?: string }>;
}) {
  const { id: rawId } = await params;
  const id = parseId(rawId);
  const color = id ? categoryColor(getHabit(id).category.color) : categoryColor("emerald");

  if (id === 0) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
        <h1 className="text-2xl font-extrabold">این عادت وجود ندارد</h1>
        <p className="text-sm leading-7 text-muted-foreground">
          شناسه عادت باید عددی بین ۱ تا {faNum(TOTAL_HABITS)} باشد.
        </p>
        <div className="flex gap-3">
          <RandomHabitButton label="یک عادت تصادفی" />
        </div>
      </div>
    );
  }

  const sp = await searchParams;
  const habit = getHabit(id);
  const level = getLevel(habit, parseLvl(sp.lvl, habit.levels.length));
  const similar = similarHabits(habit, 3);
  const prevId = id > 1 ? id - 1 : TOTAL_HABITS;
  const nextId = id < TOTAL_HABITS ? id + 1 : 1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* مسیر */}
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          خانه
        </Link>
        <ChevronLeft className="size-4" />
        <Link href={`/habits?cat=${habit.category.id}`} className="hover:text-foreground">
          {habit.category.name}
        </Link>
        <ChevronLeft className="size-4" />
        <span className="font-mono text-xs" dir="ltr">
          #{faNum(habit.id)}
        </span>
      </div>

      {/* عنوان و شناسنامه */}
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={`gap-1.5 border ${color.chip}`}>
            <CategoryIcon icon={habit.category.icon} className="size-3.5" />
            {habit.category.name}
          </Badge>
          <Badge variant="outline" className="border-white/10 bg-white/5 text-muted-foreground">
            <Layers className="size-3.5" />
            {faNum(habit.levels.length)} سطح
          </Badge>
          <Badge variant="outline" className="border-white/10 bg-white/5 font-mono text-muted-foreground" dir="ltr">
            #{faNum(habit.id)}
          </Badge>
        </div>

        <h1 className="text-3xl font-black leading-relaxed sm:text-4xl sm:leading-relaxed">
          {habit.title}
        </h1>

        <p className="text-lg leading-9 text-muted-foreground">
          {habit.summary}
        </p>
      </div>

      {/* درباره این عادت — توضیح پنج‌خطی */}
      <Card className="mb-6 gap-0 border-white/10 bg-card/50 py-5">
        <CardContent className="px-6">
          <div className="mb-3 flex items-center gap-2">
            <Info className="size-5 text-primary" />
            <h2 className="text-base font-bold">درباره این عادت</h2>
          </div>
          <p className="whitespace-pre-line text-sm leading-8 text-muted-foreground">
            {habit.description}
          </p>
        </CardContent>
      </Card>

      {/* نیت عادت */}
      <Card className="mb-6 gap-0 border-white/10 bg-card/50 py-5">
        <CardContent className="flex items-start gap-3 px-5">
          <Quote className="mt-1 size-5 shrink-0 text-primary" />
          <p className="text-sm leading-8 text-muted-foreground">{habit.benefit}</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* پیگیری: سطح‌ها با قفل + برنامه‌ی زمانی انتخابی + ثبت روزانه */}
        <ProgressTracker habit={habit} />

        {/* اشتراک‌گذاری */}
        <Card className="border-white/10 bg-card/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Hash className="size-5 text-primary" />
              لینک اختصاصی این عادت
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-xs text-muted-foreground" dir="ltr">
              /habit/{habit.id}
            </div>
            <p className="text-xs leading-6 text-muted-foreground">
              هر یک از {faNum(TOTAL_HABITS)} عادت یک لینک یکتا دارد. این لینک را
              برای دوستانت بفرست تا این عادت را ببینند و اگر خواستند، خودشان
              پیشرفت خودشان را شروع کنند.
            </p>
            <ShareButtons habit={habit} />
            <ShareImageDialog habit={habit} levelTitle={level.title} />
          </CardContent>
        </Card>
      </div>

      {/* عادت‌های مشابه */}
      <section className="mt-12">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">عادت‌های مشابه</h2>
          <Link
            href={`/habits?cat=${habit.category.id}`}
            className="text-sm font-medium text-primary hover:underline"
          >
            بیشتر در {habit.category.name}
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {similar.map((h) => (
            <HabitCard key={h.id} habit={h} showId={false} />
          ))}
        </div>
      </section>

      {/* ناوبری */}
      <div className="mt-12 flex flex-col items-center gap-6 border-t border-white/5 pt-8">
        <div className="flex w-full items-center justify-between gap-3">
          <Link
            href={`/habit/${prevId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ChevronRight className="size-4" />
            عادت قبلی
          </Link>
          <RandomHabitButton variant="secondary" label="عادت تصادفی" />
          <Link
            href={`/habit/${nextId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            عادت بعدی
            <ChevronLeft className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
