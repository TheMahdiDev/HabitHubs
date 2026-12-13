"use client";

/**
 * منوی حساب در هدر: ورود/ثبت‌نام فقط با نام و رمز عبور؛ خروج وقتی وارد شده.
 */

import { useState } from "react";
import Link from "next/link";
import { LogIn, LogOut, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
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
import { useAuth, register, login, logout } from "@/lib/account";

/** استایل ورودی‌ها — هماهنگ با تم تاریک سایت */
const inputClass =
  "h-10 w-full rounded-lg border border-white/10 bg-black/40 px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-primary/60";

export function AuthMenu() {
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (mode: "login" | "register") => {
    if (!name.trim() || !password) {
      toast.error("نام و رمز عبور را پر کن.");
      return;
    }
    setBusy(true);
    const res = mode === "login" ? await login(name, password) : await register(name, password);
    setBusy(false);
    if (res.ok) {
      toast.success(
        mode === "login" ? `خوش برگشتی، ${name.trim()}!` : "حسابت ساخته شد؛ امتیازت خودکار همگام می‌شود."
      );
      setOpen(false);
      setPassword("");
    } else {
      toast.error(res.error ?? "خطا");
    }
  };

  if (auth) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          href="/leaderboard"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-sm font-medium hover:bg-secondary"
        >
          <UserRound className="size-4 text-primary" />
          {auth.name}
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => {
            logout();
            toast("از حساب خارج شدی.");
          }}
        >
          <LogOut className="size-4" />
          <span className="hidden sm:inline">خروج</span>
        </Button>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <LogIn className="size-4" />
          ورود
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>ورود یا ثبت‌نام</DialogTitle>
          <DialogDescription>
            فقط نام و رمز عبور لازم است؛ برای این‌که امتیازت در جدول برترین‌ها دیده شود.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit("login");
          }}
        >
          <div className="grid gap-1.5">
            <label htmlFor="auth-name" className="text-sm font-medium">
              نام
            </label>
            <input
              id="auth-name"
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً مهدی"
              autoComplete="username"
              minLength={2}
              maxLength={24}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="auth-password" className="text-sm font-medium">
              رمز عبور
            </label>
            <input
              id="auth-password"
              className={inputClass}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="حداقل ۴ کاراکتر"
              autoComplete="current-password"
              minLength={4}
              maxLength={72}
              required
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="submit" disabled={busy} className="gap-2">
              {busy && <Loader2 className="size-4 animate-spin" />}
              ورود
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void submit("register")}
            >
              ساخت حساب جدید
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
