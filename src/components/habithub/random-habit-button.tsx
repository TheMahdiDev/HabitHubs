"use client";

import { useRouter } from "next/navigation";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    const id = Math.floor(Math.random() * 1_000_000) + 1;
    router.push(`/habit/${id}`);
  };

  return (
    <Button size={size} variant={variant} onClick={go} className={className}>
      <Shuffle className="size-4" />
      {label ?? "یک عادت تصادفی از یک میلیون عادت"}
    </Button>
  );
}
