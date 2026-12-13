import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { CATEGORIES } from "@/lib/habit-data";
import { listCategoryHabits, categoryPairRange, TOTAL_HABITS, PAIR_COUNT } from "@/lib/habit-engine";
import { HabitCard } from "@/components/habithubs/habit-card";
import { CategoryIcon, categoryColor } from "@/components/habithubs/category-icon";
import { RandomHabitButton } from "@/components/habithubs/random-habit-button";
import { Badge } from "@/components/ui/badge";
import { cn, faNum } from "@/lib/utils";

export const metadata: Metadata = {
  title: "کاوش عادت‌ها",
  description: "جست‌وجو در دسته‌بندی‌های ده‌گانه عادت‌ها؛ سلامت، یادگیری، آرامش، بهره‌وری و بیشتر.",
};

// این مسیر بر اساس searchParams رندر می‌شود؛ اجازه رندر مسدودکننده می‌دهیم
export const instant = false;

const PER_PAGE = 24;

function isValidCat(cat: string | undefined): boolean {
  return typeof cat === "string" && CATEGORIES.some((c) => c.id === cat);
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; page?: string }>;
}) {
  const params = await searchParams;
  const catId = isValidCat(params.cat) ? params.cat! : "health";
  const category = CATEGORIES.find((c) => c.id === catId)!;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const { habits, totalPairs, totalPages } = listCategoryHabits(catId, page, PER_PAGE);
  const color = categoryColor(category.color);
  const [, pairs] = categoryPairRange(catId);
  const approx = Math.floor((TOTAL_HABITS * pairs) / PAIR_COUNT);

  const pageNumbers: number[] = [];
  const from = Math.max(1, page - 2);
  const to = Math.min(totalPages, from + 4);
  for (let i = from; i <= to; i++) pageNumbers.push(i);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          خانه
        </Link>
        <ChevronLeft className="size-4" />
        <span className="text-foreground">کاوش عادت‌ها</span>
      </div>

      {/* دسته‌بندی‌ها */}
      <div className="mb-8 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => {
          const cc = categoryColor(c.color);
          return (
            <Link
              key={c.id}
              href={`/habits?cat=${c.id}`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                c.id === catId
                  ? cc.chip
                  : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground"
              )}
            >
              <CategoryIcon icon={c.icon} className="size-3.5" />
              {c.name}
            </Link>
          );
        })}
      </div>

      {/* سربرگ دسته */}
      <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-white/10 bg-card/50 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl border", color.chip)}>
            <CategoryIcon icon={category.icon} className="size-6" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">{category.name}</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {category.tagline} — {faNum(totalPairs)} ترکیب پایه، حدود {faNum(approx)} عادت
            </p>
          </div>
        </div>
        <Badge variant="outline" className={cn("shrink-0 border", color.chip)}>
          صفحه {faNum(page)} از {faNum(totalPages)}
        </Badge>
      </div>

      {/* شبکه عادت‌ها */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {habits.map((habit) => (
          <HabitCard key={habit.id} habit={habit} />
        ))}
      </div>

      {/* صفحه‌بندی */}
      <div className="mt-10 flex items-center justify-center gap-2">
        {page > 1 ? (
          <Link
            href={`/habits?cat=${catId}&page=${page - 1}`}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <ChevronRight className="size-4" />
            قبلی
          </Link>
        ) : (
          <span className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-lg border border-white/5 px-3 text-sm text-muted-foreground/40">
            <ChevronRight className="size-4" />
            قبلی
          </span>
        )}

        {pageNumbers.map((n) => (
          <Link
            key={n}
            href={`/habits?cat=${catId}&page=${n}`}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-lg border text-sm font-medium transition-colors",
              n === page
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-white/10 text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            {faNum(n)}
          </Link>
        ))}

        {page < totalPages ? (
          <Link
            href={`/habits?cat=${catId}&page=${page + 1}`}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            بعدی
            <ChevronLeft className="size-4" />
          </Link>
        ) : (
          <span className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-lg border border-white/5 px-3 text-sm text-muted-foreground/40">
            بعدی
            <ChevronLeft className="size-4" />
          </span>
        )}
      </div>

      <div className="mt-10 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-muted-foreground">
          بین این‌ها عادت مورد علاقه‌ات نبود؟ بگذار شانس تصمیم بگیرد.
        </p>
        <RandomHabitButton variant="outline" label="عادت تصادفی" />
      </div>
    </div>
  );
}
