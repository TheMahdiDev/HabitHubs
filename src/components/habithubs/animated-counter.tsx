"use client";

import { useEffect, useRef, useState } from "react";
import { fa } from "@/lib/utils";
import { TOTAL_HABITS } from "@/lib/habit-engine";

/** شمارنده متحرک با easing — از صفر تا هدف */
export function AnimatedCounter({
  target = TOTAL_HABITS,
  duration = 1800,
  className,
}: {
  target?: number;
  duration?: number;
  className?: string;
}) {
  const [value, setValue] = useState(0);
  const raf = useRef<number>(0);

  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setValue(Math.round(eased * target));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);

  return (
    <span className={className} suppressHydrationWarning>
      {fa(value.toLocaleString("en-US"))}
    </span>
  );
}
