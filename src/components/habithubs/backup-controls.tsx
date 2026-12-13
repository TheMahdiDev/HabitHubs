"use client";

import { useRef, useState } from "react";
import { Download, FileUp, Replace, Merge, Upload } from "lucide-react";
import { toast } from "sonner";
import { useProgress } from "@/lib/progress";
import { pushProgress } from "@/lib/account";
import {
  applyBackup,
  backupFileName,
  buildBackupJson,
  parseBackup,
  BackupParseError,
  type ParsedBackup,
} from "@/lib/backup";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fa, faNum } from "@/lib/utils";

/** دکمه‌های خروجی و ورودی فایل پشتیبان پیشرفت */
export function BackupControls() {
  const { store, overwriteStore } = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<ParsedBackup | null>(null);

  const isEmpty = Object.keys(store).length === 0;

  const onExport = () => {
    const json = buildBackupJson(store);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (isEmpty) {
      toast("پشتیبان خالی دانلود شد؛ هنوز عادتی ثبت نکرده‌ای.");
    } else {
      toast.success("فایل پشتیبان دانلود شد؛ جای امنی نگهش دار.");
    }
  };

  const onPickFile = () => fileRef.current?.click();

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // انتخاب دوباره‌ی همان فایل هم ممکن باشد
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم فایل بیشتر از حد انتظار است (سقف ۵ مگابایت).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setPending(parseBackup(String(reader.result)));
      } catch (err) {
        toast.error(err instanceof BackupParseError ? err.message : "خواندن فایل ممکن نشد.");
      }
    };
    reader.onerror = () => toast.error("خواندن فایل ممکن نشد.");
    reader.readAsText(file);
  };

  const onApply = (mode: "merge" | "replace") => {
    if (!pending) return;
    const next = applyBackup(pending.habits, mode, store);
    overwriteStore(next);
    void pushProgress(); // اگر کاربر وارد شده باشد، پیشرفت بازیابی‌شده به سرور هم می‌رود
    const label = mode === "merge" ? "با پیشرفت فعلی ادغام شد" : "بازیابی شد";
    toast.success(`پشتیبان ${label} — ${faNum(pending.meta.habitCount)} عادت.`);
    setPending(null);
  };

  const exportedAt = pending?.meta.exportedAt
    ? new Date(pending.meta.exportedAt).toLocaleString("fa-IR")
    : null;

  return (
    <div className="flex items-center gap-2">
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={onFileChange}
        className="hidden"
        aria-hidden
        tabIndex={-1}
      />

      <Button variant="outline" size="sm" onClick={onExport} className="text-muted-foreground">
        <Download className="size-4" />
        خروجی گرفتن
      </Button>

      <Button variant="outline" size="sm" onClick={onPickFile} className="text-muted-foreground">
        <Upload className="size-4" />
        بازیابی پشتیبان
      </Button>

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileUp className="size-5 text-primary" />
              بازیابی فایل پشتیبان
            </DialogTitle>
            <DialogDescription>
              این فایل شامل {faNum(pending?.meta.habitCount ?? 0)} عادت با مجموع{" "}
              {fa(pending?.meta.totalDays ?? 0)} روز انجام‌شده است
              {exportedAt ? `؛ تاریخ تهیه: ${exportedAt}` : ""}.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2 text-sm leading-7 text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">ادغام:</span> روزهای قبلی تو حفظ
              می‌شود و روزهای پشتیبان به آن اضافه می‌شود؛ رکوردها و تاریخ شروعِ قدیمی‌تر می‌مانند.
            </p>
            <p>
              <span className="font-semibold text-foreground">جایگزینی:</span> همه‌ی پیشرفت فعلی
              پاک می‌شود و فقط محتوای همین فایل می‌ماند.
            </p>
          </div>

          <DialogFooter className="gap-2 pt-1">
            <Button onClick={() => onApply("merge")}>
              <Merge className="size-4" />
              ادغام با پیشرفت فعلی
            </Button>
            <Button variant="destructive" onClick={() => onApply("replace")}>
              <Replace className="size-4" />
              جایگزینی کامل
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
