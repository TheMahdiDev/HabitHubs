import Link from "next/link";
import { ArrowLeft, Clock, CalendarClock } from "lucide-react";
import type { Habit } from "@/lib/habit-engine";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon, categoryColor } from "./category-icon";
import { cn, faNum } from "@/lib/utils";

const DIFFICULTY_STYLES = [
  "",
  "bg-green-500/15 text-green-300 border-green-500/30",
  "bg-sky-500/15 text-sky-300 border-sky-500/30",
  "bg-amber-500/15 text-amber-300 border-amber-500/30",
  "bg-rose-500/15 text-rose-300 border-rose-500/30",
];

export function HabitCard({ habit, showId = true }: { habit: Habit; showId?: boolean }) {
  const color = categoryColor(habit.category.color);

  return (
    <Link href={`/habit/${habit.id}`} className="group block">
      <Card
        className={cn(
          "h-full gap-4 border-white/10 bg-card/60 py-5 transition-all duration-300 hover:-translate-y-1 hover:bg-card",
          color.border
        )}
      >
        <CardContent className="flex flex-1 flex-col gap-3 px-5">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline" className={cn("gap-1.5 border", color.chip)}>
              <CategoryIcon icon={habit.category.icon} className="size-3.5" />
              {habit.category.name}
            </Badge>
            <div className="flex shrink-0 items-center gap-1.5">
              <Badge variant="outline" className="border-white/10 bg-white/5 text-muted-foreground">
                {faNum(habit.levels.length)} سطح
              </Badge>
              <Badge variant="outline" className={DIFFICULTY_STYLES[habit.difficulty.level]}>
                {habit.difficulty.label}
              </Badge>
            </div>
          </div>

          <h3 className="text-base font-bold leading-8 text-foreground transition-colors group-hover:text-primary">
            {habit.title}
          </h3>

          <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
            {habit.summary}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {habit.frequency}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" />
              {habit.time}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-white/5 pt-3">
            {showId ? (
              <span className="font-mono text-xs text-muted-foreground/70" dir="ltr">
                #{faNum(habit.id)}
              </span>
            ) : (
              <span />
            )}
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
              مشاهده عادت
              <ArrowLeft className="size-3.5" />
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
