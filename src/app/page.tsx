import Link from "next/link";
import {
  ArrowLeft,
  BookOpenCheck,
  Compass,
  Database,
  Link2,
  Repeat,
  Sparkles,
} from "lucide-react";
import { CATEGORIES } from "@/lib/habit-data";
import {
  TOTAL_HABITS,
  LEVEL_COUNT,
  SCHEDULE_COUNT,
  getHabit,
  findHabitId,
  categoryHabitCount,
  categoryLevelCount,
} from "@/lib/habit-engine";
import { HabitCard } from "@/components/habithubs/habit-card";
import { RandomHabitButton } from "@/components/habithubs/random-habit-button";
import { AnimatedCounter } from "@/components/habithubs/animated-counter";
import { CategoryIcon, categoryColor } from "@/components/habithubs/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn, faNum } from "@/lib/utils";

/** عادت‌های منتخب صفحه اصلی — هر عمل یک عادت است */
const FEATURED_ACTIONS = [
  "چرخه خواب منظم",
  "کتاب خواندن",
  "دویدن",
  "مدیتیشن تنفس آگاهانه",
  "نوشیدن آب",
  "نوشتن سپاسگزاری",
  "یادگیری برنامه‌نویسی",
  "شام خانوادگی بدون گوشی",
  "یادگیری واژه‌های زبان انگلیسی",
];

function featuredHabits() {
  const ids = FEATURED_ACTIONS.map((a) => findHabitId(a)).filter(
    (id): id is number => id !== null
  );
  if (ids.length === 0) return [1, 2, 3].map((id) => getHabit(id));
  return ids.map((id) => getHabit(id));
}

const STEPS = [
  {
    icon: Compass,
    title: "عادتت را انتخاب کن",
    text: "هر عمل یک عادت است با سطح‌های آسان تا حماسی؛ بین ده دسته‌ی زندگی‌ات گشت بزن، تکرار و ساعت و بازه‌ی چالش را خودت انتخاب کن و شروع کن. هر عادت شناسه و لینک اختصاصی خودش را دارد.",
  },
  {
    icon: BookOpenCheck,
    title: "هر روز انجامش بده و ثبت کن",
    text: "با هر بار زدن دکمه «انجامش دادم»، روزت ثبت می‌شود؛ بعد از کامل شدن هر سطح، سطح بعدی باز می‌شود و عادت قدم‌به‌قدم سنگین‌تر و ریشه‌دارتر می‌شود.",
  },
  {
    icon: Link2,
    title: "حساب بساز تا همه‌جا با تو باشد",
    text: "با نام و رمز عبور وارد شو؛ پیشرفتت روی همه‌ی دستگاه‌هایت همگام می‌شود و امتیازت به‌صورت خودکار در جدول برترین‌ها می‌نشیند. لینک عادتت را هم می‌توانی با دوستانت به اشتراک بگذاری.",
  },
];

export default function HomePage() {
  const featured = featuredHabits();

  return (
    <div className="flex flex-col">
      {/* ─── قهرمان ─── */}
      <section className="relative overflow-hidden">
        <div className="grid-bg absolute inset-0" aria-hidden />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 pb-16 pt-20 text-center sm:pt-24">
          <Badge variant="outline" className="gap-2 border-primary/40 bg-primary/10 px-4 py-1.5 text-sm text-primary">
            <Sparkles className="size-4" />
            {faNum(TOTAL_HABITS)} عادت متمایز در {faNum(LEVEL_COUNT)} سطح
          </Badge>

          <h1 className="max-w-3xl text-4xl font-black leading-[1.5] sm:text-5xl sm:leading-[1.5]">
            عادت بعدی زندگی‌ات
            <br />
            اینجا <span className="gradient-text">پیدا می‌شود</span>
          </h1>

          <p className="max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg sm:leading-8">
            هر عادت یک عمل واقعی است با سطح‌بندی از آسان تا حماسی؛ از «۳۰ دقیقه دیتاکس
            روزانه» شروع کن و پله‌پله تا «۲ ساعت» بالا برو — سطح بعدی فقط وقتی باز می‌شود که
            سطح فعلی کامل شود. تکرار، ساعت و بازه‌ی چالش هم به انتخاب خودت است؛ پیشرفتت با
            حساب کاربری روی همه‌ی دستگاه‌ها می‌ماند و هر عادت لینک اختصاصی خودش را دارد.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <RandomHabitButton />
            <Button size="lg" variant="outline" asChild>
              <Link href="/habits">
                کاوش دسته‌بندی‌ها
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-8 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="glass rounded-2xl px-3 py-4">
              <div className="text-2xl font-black text-primary">
                <AnimatedCounter target={TOTAL_HABITS} />
              </div>
              <div className="mt-1 text-xs text-muted-foreground">عادت متمایز</div>
            </div>
            <div className="glass rounded-2xl px-3 py-4">
              <div className="text-2xl font-black text-violet-300">{faNum(LEVEL_COUNT)}</div>
              <div className="mt-1 text-xs text-muted-foreground">سطح عادت</div>
            </div>
            <div className="glass rounded-2xl px-3 py-4">
              <div className="text-2xl font-black text-amber-300">{faNum(10)}</div>
              <div className="mt-1 text-xs text-muted-foreground">دسته‌ی زندگی</div>
            </div>
            <div className="glass rounded-2xl px-3 py-4">
              <div className="text-2xl font-black text-sky-300">
                {faNum(SCHEDULE_COUNT)}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">ترکیب برنامه‌ی زمانی</div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── دسته‌بندی‌ها ─── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">ده دسته، یک هدف: تو</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground sm:text-base">
              هر دسته ده‌ها عادت با چند سطح دارد؛ برای باز شدن هر سطح باید سطح قبلی کامل شود.
            </p>
          </div>
          <Link href="/habits" className="hidden shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline sm:inline-flex">
            همه عادت‌ها
            <ArrowLeft className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((cat) => {
            const color = categoryColor(cat.color);
            const catHabits = categoryHabitCount(cat.id);
            const catLevels = categoryLevelCount(cat.id);
            return (
              <Link key={cat.id} href={`/habits?cat=${cat.id}`} className="group block">
                <Card className={cn("h-full gap-0 border-white/10 bg-card/50 py-5 transition-all duration-300 hover:-translate-y-1 hover:bg-card", color.border)}>
                  <CardContent className="flex flex-col gap-2 px-4">
                    <span className={cn("flex size-10 items-center justify-center rounded-xl border", color.chip)}>
                      <CategoryIcon icon={cat.icon} />
                    </span>
                    <h3 className="mt-1 text-sm font-bold leading-6">{cat.name}</h3>
                    <p className="text-xs leading-5 text-muted-foreground">{cat.tagline}</p>
                    <p className={cn("mt-1 text-xs font-bold", color.text)}>
                      {faNum(catHabits)} عادت · {faNum(catLevels)} سطح
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ─── عادت‌های منتخب ─── */}
      <section className="border-y border-white/5 bg-white/[0.02] py-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-8">
            <Badge variant="outline" className="mb-3 gap-1.5 border-amber-500/30 bg-amber-500/10 text-amber-300">
              <Repeat className="size-3.5" />
              منتخب هفته
            </Badge>
            <h2 className="text-2xl font-extrabold sm:text-3xl">چند عادت که زندگی را عوض می‌کنند</h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              روی هر کدام بزن، سطح اولش را شروع کن و اگر دوستش داشتی تا سطح آخرش برو.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((habit) => (
              <HabitCard key={habit.id} habit={habit} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── چطور کار می‌کند ─── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14">
        <h2 className="mb-8 text-2xl font-extrabold sm:text-3xl">چطور کار می‌کند؟</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <Card key={step.title} className="gap-0 border-white/10 bg-card/50 py-6">
              <CardContent className="flex flex-col gap-3 px-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <step.icon className="size-5" />
                  </span>
                  <span className="font-mono text-3xl font-black text-white/10" dir="ltr">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="font-bold">{step.title}</h3>
                <p className="text-sm leading-7 text-muted-foreground">{step.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-6 gap-0 border-primary/20 bg-primary/5 py-6">
          <CardContent className="flex flex-col items-start gap-2 px-6 sm:flex-row sm:items-center sm:gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Database className="size-5" />
            </span>
            <p className="text-sm leading-7 text-muted-foreground">
              <span className="font-bold text-foreground">حریم خصوصی:</span>{" "}
              بدون ورود، پیشرفت فقط در localStorage مرورگر خودت ذخیره می‌شود؛ با حساب کاربری،
              پیشرفتت فقط با نام و رمز خودت قابل دسترسی است و روی همه‌ی دستگاه‌هایت همگام
              می‌شود. در جدول برترین‌ها هم فقط ۵ نفر اول با خلاصه‌ی امتیاز دیده می‌شوند.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* ─── دعوت پایانی ─── */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-20">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-emerald-500/10 to-transparent px-6 py-14 text-center">
          <div className="grid-bg absolute inset-0" aria-hidden />
          <div className="relative flex flex-col items-center gap-5">
            <h2 className="max-w-xl text-2xl font-black leading-relaxed sm:text-3xl sm:leading-relaxed">
              امروز اولین روزِ{" "}
              <span className="gradient-text">نسخه بهتر تو</span> است
            </h2>
            <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              یک عادت تصادفی بگیر؛ از سطح ۱ شروع کن و با کامل شدن هر سطح، یک پله بالاتر برو.
            </p>
            <RandomHabitButton size="lg" />
          </div>
        </div>
      </section>
    </div>
  );
}
