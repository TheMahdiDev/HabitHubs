import {
  BookOpen,
  Coins,
  Dumbbell,
  Flower2,
  HeartHandshake,
  Home,
  Palette,
  Salad,
  Smartphone,
  Target,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  Dumbbell,
  BookOpen,
  Flower2,
  Target,
  Coins,
  HeartHandshake,
  Palette,
  Home,
  Smartphone,
  Salad,
};

/** کلاس‌های رنگی هر دسته — به‌صورت رشته کامل برای Tailwind */
const COLOR_CLASSES: Record<string, { chip: string; text: string; border: string }> = {
  emerald: {
    chip: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    text: "text-emerald-300",
    border: "hover:border-emerald-500/50",
  },
  violet: {
    chip: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    text: "text-violet-300",
    border: "hover:border-violet-500/50",
  },
  sky: {
    chip: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    text: "text-sky-300",
    border: "hover:border-sky-500/50",
  },
  amber: {
    chip: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    text: "text-amber-300",
    border: "hover:border-amber-500/50",
  },
  yellow: {
    chip: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
    text: "text-yellow-300",
    border: "hover:border-yellow-500/50",
  },
  rose: {
    chip: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    text: "text-rose-300",
    border: "hover:border-rose-500/50",
  },
  fuchsia: {
    chip: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
    text: "text-fuchsia-300",
    border: "hover:border-fuchsia-500/50",
  },
  teal: {
    chip: "bg-teal-500/15 text-teal-300 border-teal-500/30",
    text: "text-teal-300",
    border: "hover:border-teal-500/50",
  },
  cyan: {
    chip: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    text: "text-cyan-300",
    border: "hover:border-cyan-500/50",
  },
  green: {
    chip: "bg-green-500/15 text-green-300 border-green-500/30",
    text: "text-green-300",
    border: "hover:border-green-500/50",
  },
};

export function CategoryIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon = ICONS[icon] ?? Dumbbell;
  return <Icon className={cn("size-5", className)} />;
}

export function categoryColor(color: string) {
  return COLOR_CLASSES[color] ?? COLOR_CLASSES.emerald;
}
