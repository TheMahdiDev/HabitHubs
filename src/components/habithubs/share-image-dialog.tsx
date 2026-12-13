"use client";

/**
 * تولید تصویر عادت برای پست در شبکه‌های اجتماعی.
 * کارت اشتراک‌گذاری روی <canvas> رسم می‌شود (بدون سرور و بدون وابستگی بیرونی)
 * و در سه قالب مربعی، استوری و افقی قابل دانلود یا کپی است.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardCheck, Download, ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { TOTAL_HABITS, type Habit } from "@/lib/habit-engine";
import { computeStreak, useProgress } from "@/lib/progress";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn, fa, faNum } from "@/lib/utils";

/** رنگ هگز هر دسته برای رسم روی کانواس */
const CATEGORY_HEX: Record<string, string> = {
  emerald: "#34d399",
  violet: "#a78bfa",
  sky: "#38bdf8",
  amber: "#fbbf24",
  yellow: "#facc15",
  rose: "#fb7185",
  fuchsia: "#e879f9",
  teal: "#2dd4bf",
  cyan: "#22d3ee",
  green: "#4ade80",
};

const FORMATS = [
  { id: "square", label: "مربعی", hint: "اینستاگرام", w: 1080, h: 1080 },
  { id: "story", label: "استوری", hint: "ریلز و واتساپ", w: 1080, h: 1920 },
  { id: "wide", label: "افقی", hint: "تلگرام و ایکس", w: 1200, h: 675 },
] as const;

type FormatId = (typeof FORMATS)[number]["id"];

/** مستطیل با گوشه‌ی گرد (بدون وابستگی به roundRect مرورگر) */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** شکستن متن فارسی به سطرها بر اساس عرض اندازه‌گیری‌شده */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface CardStats {
  streak: number;
  days: number;
}

/** رسم کامل کارت روی کانواس با ابعاد قالب انتخابی */
async function drawCard(
  canvas: HTMLCanvasElement,
  habit: Habit,
  headline: string,
  format: (typeof FORMATS)[number],
  stats: CardStats | null
) {
  const { w, h } = format;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const accent = CATEGORY_HEX[habit.category.color] ?? "#34d399";
  const m = Math.min(w, h); // واحد مقیاس چیدمان عمودی (مستقل از قالب)
  const pad = Math.round(m * 0.085);
  // در قالب استوری محتوا به سمت مرکز قاب کشیده می‌شود
  const shift = format.id === "story" ? Math.round(h * 0.1) : 0;

  // پس‌زمینه‌ی تیره با هاله‌ی رنگ دسته
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0b1210");
  bg.addColorStop(1, "#050807");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, w * 0.75);
  glow.addColorStop(0, `${accent}2e`);
  glow.addColorStop(1, "#00000000");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // قاب ظریف دور کارت
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = Math.max(2, Math.round(w * 0.003));
  roundRect(ctx, pad * 0.45, pad * 0.45, w - pad * 0.9, h - pad * 0.9, Math.round(w * 0.04));
  ctx.stroke();

  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // ─── برند بالا ───
  const brandSize = Math.round(m * 0.045);
  const logo = Math.round(brandSize * 1.5);
  const logoX = w - pad - logo;
  const logoY = pad;
  ctx.fillStyle = accent;
  roundRect(ctx, logoX, logoY, logo, logo, Math.round(logo * 0.28));
  ctx.fill();
  ctx.fillStyle = "#05100c";
  ctx.font = `900 ${Math.round(logo * 0.62)}px ${getFontFamily()}`;
  ctx.direction = "ltr";
  ctx.fillText("H", logoX + logo / 2, logoY + logo * 0.72);
  ctx.direction = "rtl";

  ctx.fillStyle = "#e7f6ef";
  ctx.font = `800 ${brandSize}px ${getFontFamily()}`;
  ctx.textAlign = "right";
  ctx.fillText("HabitHubs", logoX - Math.round(brandSize * 0.35), logoY + logo * 0.52);
  ctx.fillStyle = "#9fb8ab";
  ctx.font = `400 ${Math.round(brandSize * 0.55)}px ${getFontFamily()}`;
  ctx.fillText(
    `${faNum(TOTAL_HABITS)} عادت برای توسعه فردی`,
    logoX - Math.round(brandSize * 0.35),
    logoY + logo * 0.98
  );
  ctx.textAlign = "center";

  // ─── نشان دسته ───
  const catSize = Math.round(m * 0.03);
  ctx.font = `600 ${catSize}px ${getFontFamily()}`;
  const catText = habit.category.name;
  const catW = ctx.measureText(catText).width + catSize * 2.2;
  const catH = catSize * 2.1;
  const brandBottom = logoY + logo;
  const catY = brandBottom + Math.round(m * 0.035) + shift;
  ctx.fillStyle = `${accent}1f`;
  roundRect(ctx, (w - catW) / 2, catY, catW, catH, catH / 2);
  ctx.fill();
  ctx.strokeStyle = `${accent}55`;
  ctx.lineWidth = Math.max(1.5, w * 0.0018);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillText(catText, w / 2, catY + catH * 0.72);

  // ─── عنوان عادت (حداکثر ۴ سطر؛ در قالب افقی ۳ سطر) ───
  const maxLines = format.id === "wide" ? 3 : 4;
  const titleSize = Math.round(
    w * (format.id === "story" ? 0.062 : format.id === "wide" ? 0.046 : 0.058)
  );
  ctx.fillStyle = "#f4faf7";
  ctx.font = `900 ${titleSize}px ${getFontFamily()}`;
  const maxTitleW = w - pad * 2;
  let lines = wrapText(ctx, headline, maxTitleW);
  if (lines.length > maxLines) {
    // سطرهای اضافه در سطر آخر با سه‌نقطه جمع می‌شود
    const kept = lines.slice(0, maxLines - 1);
    let last = kept[kept.length - 1];
    while (ctx.measureText(`${last}…`).width > maxTitleW && last.includes(" ")) {
      last = last.slice(0, last.lastIndexOf(" "));
    }
    kept[kept.length - 1] = `${last}…`;
    lines = [...kept, `${lines[maxLines - 1]}…`];
  }
  const lineH = titleSize * 1.75;
  const titleTop = catY + catH + lineH * 0.75;
  ctx.fillStyle = "#f4faf7";
  lines.slice(0, maxLines).forEach((line, i) => {
    ctx.fillText(line, w / 2, titleTop + i * lineH);
  });

  // ─── برنامه‌ی زمانی ───
  const metaY = titleTop + lines.length * lineH + Math.round(titleSize * 0.3);
  const metaSize = Math.round(m * 0.03);
  ctx.fillStyle = "#a9c4b6";
  ctx.font = `400 ${metaSize}px ${getFontFamily()}`;
  const firstLevel = habit.levels[0];
  const lastLevel = habit.levels[habit.levels.length - 1];
  ctx.fillText(
    `${firstLevel.measure} تا ${lastLevel.measure} · ${faNum(habit.levels.length)} سطح`,
    w / 2,
    metaY
  );

  // ─── بلوک پیشرفت یا دعوت ───
  const blockY = metaY + Math.round(m * 0.05);
  if (stats && stats.days > 0) {
    const bigSize = Math.round(m * 0.085);
    const smallSize = Math.round(m * 0.028);
    const cellGap = Math.round(m * 0.05);
    const cells = [
      { v: fa(stats.days), label: "روز انجام‌شده" },
      { v: fa(stats.streak), label: "زنجیره‌ی فعلی" },
    ];
    const cellW = Math.round(w * 0.3);
    cells.forEach((cell, i) => {
      const cx = w / 2 + (i === 0 ? -(cellW + cellGap) / 2 : (cellW + cellGap) / 2);
      ctx.fillStyle = "#f4faf7";
      ctx.font = `900 ${bigSize}px ${getFontFamily()}`;
      ctx.fillText(cell.v, cx, blockY + bigSize);
      ctx.fillStyle = "#9fb8ab";
      ctx.font = `400 ${smallSize}px ${getFontFamily()}`;
      ctx.fillText(cell.label, cx, blockY + bigSize + smallSize * 1.8);
    });
    ctx.strokeStyle = "#ffffff22";
    ctx.lineWidth = Math.max(1.5, w * 0.0015);
    ctx.beginPath();
    ctx.moveTo(w / 2, blockY + bigSize * 0.15);
    ctx.lineTo(w / 2, blockY + bigSize * 1.05);
    ctx.stroke();
  } else {
    const ctaSize = Math.round(m * 0.036);
    ctx.fillStyle = accent;
    ctx.font = `700 ${ctaSize}px ${getFontFamily()}`;
    ctx.fillText("از امروز شروع کن؛ زنجیره‌ات را بساز", w / 2, blockY + ctaSize);
  }

  // ─── پانویس: لینک و امضا ───
  const footSize = Math.round(m * 0.026);
  const url = `${window.location.origin}/habit/${habit.id}`;
  ctx.fillStyle = "#7fae95";
  ctx.font = `500 ${footSize}px ${getFontFamily()}`;
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  ctx.fillText(url, w / 2, h - Math.round(m * 0.13));
  ctx.direction = "rtl";
  ctx.fillStyle = "#5f8570";
  ctx.font = `400 ${footSize}px ${getFontFamily()}`;
  ctx.fillText(
    `ساخته شده توسط مهدی ولایتی · عادت شماره ${faNum(habit.id)}`,
    w / 2,
    h - Math.round(m * 0.075)
  );
}

/** نام فونت وزیرمتن از متغیر CSS (برای رسم روی کانواس) */
function getFontFamily(): string {
  if (typeof window === "undefined") return "sans-serif";
  return (
    getComputedStyle(document.documentElement).getPropertyValue("--font-vazir").trim() ||
    "sans-serif"
  );
}

/** بارگذاری فونت‌های لازم پیش از رسم (با یک تلاش مجدد برای خطای گذرای شبکه) */
async function ensureFonts() {
  const fam = getFontFamily();
  const sample = "HabitHubs آب ۰۱۲۳۴۵۶۷۸۹";
  const loadAll = () =>
    Promise.allSettled([
      document.fonts.load(`900 72px ${fam}`, sample),
      document.fonts.load(`700 72px ${fam}`, sample),
      document.fonts.load(`600 40px ${fam}`, sample),
      document.fonts.load(`400 32px ${fam}`, sample),
    ]);
  await loadAll();
  if (document.fonts.status !== "loaded") {
    await new Promise((resolve) => setTimeout(resolve, 150));
    await loadAll();
  }
}

export function ShareImageDialog({
  habit,
  levelTitle,
}: {
  habit: Habit;
  levelTitle?: string;
}) {
  const headline = levelTitle ?? habit.levels[0].title;
  const [formatId, setFormatId] = useState<FormatId>("square");
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { getProgress } = useProgress();
  const format = FORMATS.find((f) => f.id === formatId)!;

  const progress = getProgress(habit.id);
  const stats: CardStats | null = useMemo(
    () =>
      progress && progress.d.length > 0
        ? { streak: computeStreak(progress.d), days: progress.d.length }
        : null,
    [progress]
  );

  // رسم کارت؛ در نخستین باز شدن، محتوای دیالوگ (کانواس) با تأخیر کوتاه mount می‌شود
  // و افکت اول به آن نمی‌رسد؛ تا رسیدن کانواس، فریم‌به‌فریم تلاش می‌کنیم.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const tryDraw = async (attempt = 0): Promise<void> => {
      const canvas = canvasRef.current;
      if (!canvas) {
        if (!cancelled && attempt < 20) {
          requestAnimationFrame(() => void tryDraw(attempt + 1));
        }
        return;
      }
      await ensureFonts();
      if (cancelled) return;
      await drawCard(canvas, habit, headline, format, stats);
      if (!cancelled) setReady(true);
    };
    void tryDraw();
    return () => {
      cancelled = true;
    };
  }, [open, habit, headline, format, stats]);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error("ساخت فایل تصویر ممکن نشد.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `habithubs-habit-${habit.id}-${formatId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("تصویر دانلود شد؛ آماده‌ی پست گذاشتن است.");
    }, "image/png");
  };

  const copy = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (!blob) throw new Error("blob");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("تصویر در کلیپ‌بورد کپی شد؛ همین‌جا paste کن.");
    } catch {
      toast.error("مرورگر اجازه‌ی کپی تصویر نداد؛ از دانلود استفاده کن.");
    }
  };

  const previewStyle =
    format.h > format.w
      ? { height: "min(56vh, 460px)", width: "auto" }
      : { width: "100%", height: "auto" };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setReady(false); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 text-emerald-300 hover:text-emerald-200">
          <ImageIcon className="size-4" />
          تصویر پست
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="size-5 text-primary" />
            تصویر اشتراک‌گذاری عادت
          </DialogTitle>
          <DialogDescription>
            کارت آماده برای پست در اینستاگرام، تلگرام، ایکس و واتساپ؛ دانلود کن یا مستقیم کپی کن.
          </DialogDescription>
        </DialogHeader>

        {/* انتخاب قالب */}
        <div className="grid grid-cols-3 gap-2">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormatId(f.id)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 text-center transition-colors",
                f.id === formatId
                  ? "border-primary/60 bg-primary/10 text-foreground"
                  : "border-white/10 bg-secondary/30 text-muted-foreground hover:bg-secondary/50"
              )}
            >
              <span className="text-sm font-bold">{f.label}</span>
              <span className="text-[10px] leading-4">{f.hint}</span>
              <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                {f.w}×{f.h}
              </span>
            </button>
          ))}
        </div>

        {/* پیش‌نمایش */}
        <div className="flex min-h-[220px] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/40 py-3">
          {!ready && (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              در حال ساخت تصویر…
            </span>
          )}
          <canvas
            ref={canvasRef}
            style={{ ...previewStyle, display: ready ? "block" : "none", borderRadius: "12px" }}
            aria-label={`پیش‌نمایش تصویر عادت ${habit.title}`}
          />
        </div>

        <DialogFooter className="gap-2">
          <Button onClick={download} disabled={!ready}>
            <Download className="size-4" />
            دانلود تصویر
          </Button>
          <Button variant="outline" onClick={copy} disabled={!ready}>
            {copied ? <ClipboardCheck className="size-4 text-emerald-400" /> : <ImageIcon className="size-4" />}
            {copied ? "کپی شد" : "کپی در کلیپ‌بورد"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
