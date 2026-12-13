"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Repeat, Shuffle, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthMenu } from "@/components/habithubs/auth-menu";
import { TOTAL_HABITS } from "@/lib/habit-engine";

const NAV_ITEMS = [
  { href: "/", label: "خانه" },
  { href: "/habits", label: "کاوش عادت‌ها" },
  { href: "/my-habits", label: "عادت‌های من" },
  { href: "/leaderboard", label: "برترین‌ها", icon: Trophy },
];

export function SiteHeader() {
  const router = useRouter();

  const goRandom = () => {
    const id = Math.floor(Math.random() * TOTAL_HABITS) + 1;
    router.push(`/habit/${id}`);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="glow-primary flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-black">
            <Repeat className="size-5" strokeWidth={2.5} />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Habit<span className="gradient-text">Hubs</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {item.icon && <item.icon className="size-4" />}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <AuthMenu />
          <Button variant="outline" size="sm" onClick={goRandom} className="gap-2">
            <Shuffle className="size-4" />
            <span className="hidden sm:inline">عادت تصادفی</span>
          </Button>
        </div>
      </div>

      <nav className="flex items-center justify-center gap-1 border-t border-white/5 px-4 py-2 md:hidden">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
