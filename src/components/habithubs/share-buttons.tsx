"use client";

import { useState } from "react";
import { Check, Copy, Link2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Habit } from "@/lib/habit-engine";

function shareText(habit: Habit): string {
  return `${habit.title} — عادت شماره ${habit.id} در HabitHubs`;
}

export function ShareButtons({ habit }: { habit: Habit }) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("لینک اختصاصی این عادت کپی شد.");
    } catch {
      toast.error("کپی نشد؛ لینک را از نوار آدرس کپی کن.");
    }
  };

  const shareNative = async () => {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: shareText(habit), text: shareText(habit), url });
      } catch {
        // کاربر انصراف داد
      }
    } else {
      copyLink();
    }
  };

  const telegramShare = () => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(shareText(habit));
    window.open(`https://t.me/share/url?url=${url}&text=${text}`, "_blank", "noopener");
  };

  const xShare = () => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(shareText(habit));
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, "_blank", "noopener");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={copyLink} variant="outline" className="gap-2">
        {copied ? <Check className="size-4 text-emerald-400" /> : <Link2 className="size-4" />}
        {copied ? "کپی شد" : "کپی لینک عادت"}
      </Button>
      <Button onClick={shareNative} variant="outline" className="gap-2">
        <Copy className="size-4" />
        اشتراک‌گذاری
      </Button>
      <Button onClick={telegramShare} variant="outline" className="gap-2 text-sky-300 hover:text-sky-200">
        <Send className="size-4" />
        تلگرام
      </Button>
      <Button onClick={xShare} variant="outline" className="gap-2 text-muted-foreground">
        <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
        ایکس
      </Button>
    </div>
  );
}
