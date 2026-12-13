import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/habithubs/site-header";
import { SiteFooter } from "@/components/habithubs/site-footer";
import { Toaster } from "@/components/ui/sonner";

const vazir = Vazirmatn({
  subsets: ["arabic"],
  variable: "--font-vazir",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HabitHubs — عادت‌های سطح‌بندی‌شده برای توسعه فردی",
    template: "%s | HabitHubs",
  },
  description:
    "صدها عادت متمایز با سطح‌بندی از آسان تا حماسی؛ سطح مناسب خودت را انتخاب کن، هر روز انجامش بده، در جدول برترین‌ها بالا بیا و پیشرفتت را به اشتراک بگذار.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazir.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <Toaster position="bottom-center" dir="rtl" richColors />
      </body>
    </html>
  );
}
