import { FileText, Send, Repeat } from "lucide-react";

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-black/30">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-10 text-center">
        <div className="flex items-center gap-2 text-lg font-extrabold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 text-black">
            <Repeat className="size-4" strokeWidth={2.5} />
          </span>
          <span>
            Habit<span className="gradient-text">Hubs</span>
          </span>
        </div>

        <p className="text-sm leading-7 text-muted-foreground">
          عادت‌هایی با سطح‌بندی واقعی برای توسعه فردی — بدون ورود، پیشرفتت در مرورگر خودت
          ذخیره می‌شود و با حساب کاربری روی همه‌ی دستگاه‌هایت همگام می‌شود؛ امن و خصوصی.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
          <span className="font-semibold text-foreground">
            ساخته شده توسط مهدی ولایتی
          </span>
          <span className="text-muted-foreground">·</span>
          <a
            href="https://github.com/TheMahdiDev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary"
          >
            <GithubIcon className="size-4" />
            گیت‌هاب
          </a>
          <span className="text-muted-foreground">·</span>
          <a
            href="https://github.com/TheMahdiDev/TheMahdiDev-CV"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary"
          >
            <FileText className="size-4" />
            رزومه
          </a>
          <span className="text-muted-foreground">·</span>
          <a
            href="https://t.me/TheMahdiDev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary"
          >
            <Send className="size-4" />
            تلگرام
          </a>
        </div>

        <p className="text-xs text-muted-foreground/60">
          HabitHubs © ۲۰۲۶ — عادت امروز، تغییر فردا
        </p>
      </div>
    </footer>
  );
}
