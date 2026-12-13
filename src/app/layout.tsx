import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/habithub/site-header";
import { SiteFooter } from "@/components/habithub/site-footer";
import { Toaster } from "@/components/ui/sonner";

const vazir = Vazirmatn({
  subsets: ["arabic"],
  variable: "--font-vazir",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HabitHub — یک میلیون عادت برای توسعه فردی",
    template: "%s | HabitHub",
  },
  description:
    "۱٬۰۰۰٬۰۰۰ عادت متمایز برای رشد و توسعه فردی؛ عادتت را انتخاب کن، هر روز انجامش بده و پیشرفتت را با لینک اختصاصی به اشتراک بگذار.",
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
