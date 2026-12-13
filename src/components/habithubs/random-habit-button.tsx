"use client";

import { useRouter } from "next/navigation";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TOTAL_HABITS } from "@/lib/habit-engine";

export function RandomHabitButton({
  size = "lg",
  variant = "default",
  className,
  label,
}: {
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "outline" | "secondary" | "ghost";
  className?: string;
  label?: string;
}) {
  const router = useRouter();

  const go = () => {
    const id = Math.floor(Math.random() * TOTAL_HABITS) + 1;
    router.push(`/habit/${id}`);
  };

  return (
    <Button size={size} variant={variant} onClick={go} className={className}>
      <Shuffle className="size-4" />
      {label ?? "یک عادت تصادفی از میان همه عادت‌ها"}
    </Button>
  );
}
