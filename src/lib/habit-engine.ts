/**
 * موتور عادت‌های HabitHubs — مدل «هر عمل، یک عادت با چند سطح»
 * هر شناسه (۱ تا TOTAL_HABITS) دقیقاً به یک عادت نگاشت می‌شود.
 * عادت = عمل × سطح‌ها؛ مقدارهای هر عمل (مثل ۳۰ دقیقه و ۲ ساعت دیتاکس)
 * به‌جای عادت‌های جداگانه، «سطح»های همان یک عادت‌اند که از آسان به سخت
 * مرتب می‌شوند و سطح بعدی فقط پس از کامل شدن سطح قبلی باز می‌شود.
 * تکرار/ساعت/بازه چالش، برنامه‌ی زمانی است که کاربر خودش انتخاب می‌کند.
 */

import {
  ACTIONS,
  CATEGORIES,
  DURATIONS,
  FREQUENCIES,
  TIMES,
  type CategoryDef,
  type Measure,
} from "./habit-data";
import { buildDescription } from "./habit-copy";
import { faNum } from "./utils";

/** تعداد ترکیب‌های برنامه‌ی زمانی قابل انتخاب برای هر عادت (تکرار × ساعت × بازه) */
export const SCHEDULE_COUNT = FREQUENCIES.length * TIMES.length * DURATIONS.length;

/** تعداد کل عادت‌ها — هر عمل دقیقاً یک عادت است */
export const TOTAL_HABITS = ACTIONS.length;

/** تعداد کل سطح‌ها در کل پایگاه */
export const LEVEL_COUNT = ACTIONS.reduce((sum, act) => sum + act.m.length, 0);

/** تعداد روز ثبت‌شده‌ی لازم برای کامل شدن هر سطح و باز شدن سطح بعد */
export const LEVEL_REQUIRED_DAYS = 21;

/**
 * تعداد برنامه‌های زمانی در نسخه‌ی قدیمی موتور که عادت‌ها را
 * «عمل × برنامه» می‌ساخت؛ فقط برای مهاجرت شناسه‌های پیشرفت قدیمی به‌کار می‌رود.
 */
export const LEGACY_SCHEDULE_COUNT = SCHEDULE_COUNT;

export interface HabitLevel {
  measure: string; // برچسب سطح («۳۰ دقیقه»)
  title: string; // عنوان کامل سطح («۳۰ دقیقه دیتاکس روزانه»)
  difficulty: { label: string; level: 1 | 2 | 3 | 4 };
}

export interface Habit {
  id: number; // ۱ تا TOTAL_HABITS
  category: CategoryDef;
  action: string;
  title: string; // عنوان عادت (متن عمل)
  summary: string; // خط کوتاه برای کارت‌ها و متادیتا
  description: string; // توضیح پنج‌خطی صفحه‌ی عادت
  benefit: string;
  levels: HabitLevel[]; // مرتب از آسان‌ترین (سطح ۱) به سخت‌ترین
}

/** تبدیل ارقام فارسی/عربی به لاتین برای تحلیل عدد */
function toLatinDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function measureTitle(actionText: string, measure: Measure): string {
  if (typeof measure === "string") return `${measure} ${actionText}`;
  return measure.t;
}

function measureLabel(measure: Measure): string {
  return typeof measure === "string" ? measure : measure.m;
}

/**
 * استخراج مقدار عددی و کلاس واحد از متن سطح برای مقایسه‌ی سختی.
 * دقیقه/ساعت به ثانیه و کیلومتر/متر/قدم به متر تبدیل می‌شود؛
 * متن‌های بدون عدد (مثل «نیم‌روز» یا «صفر») قابل مقایسه نیستند.
 */
function parseMeasureQuantity(text: string): { value: number; cls: string } | null {
  const latin = toLatinDigits(text);
  const num = latin.match(/\d+/);
  if (!num) return null;
  let value = parseInt(num[0], 10);
  if (/هزار/.test(text)) value *= 1000;
  let cls = "count";
  if (/دقیقه|ساعت|ثانیه/.test(text)) {
    cls = "time";
    if (/ساعت/.test(text)) value *= 3600;
    else if (/دقیقه/.test(text)) value *= 60;
  } else if (/کیلومتر|متر|قدم/.test(text)) {
    cls = "dist";
    if (/کیلومتر/.test(text)) value *= 1000;
  }
  return { value, cls };
}

/** مرتب‌سازی سطح‌های یک عمل از آسان به سخت (قطعی و پایدار) */
function sortedMeasures(measures: Measure[]): Measure[] {
  return measures
    .map((m, i) => ({ m, i, q: parseMeasureQuantity(measureLabel(m)) }))
    .sort((x, y) => {
      if (x.q && y.q && x.q.cls === y.q.cls && x.q.value !== y.q.value) {
        return x.q.value - y.q.value;
      }
      if (x.q && !y.q) return -1; // سطح‌های عددی قبل از متن‌های ویژه
      if (!x.q && y.q) return 1;
      return x.i - y.i; // ترتیب مؤلف
    })
    .map((e) => e.m);
}

const DIFFICULTY_LABELS = ["", "آسان", "متوسط", "چالشی", "حماسی"] as const;

/** برچسب دشواری بر اساس جایگاه سطح در مقياس عمل */
function positionLevel(i: number, n: number): 1 | 2 | 3 | 4 {
  if (n <= 1) return 2;
  const t = i / (n - 1);
  if (t < 0.34) return 1;
  if (t < 0.67) return 2;
  if (t < 0.9) return 3;
  return 4;
}

/** سطح‌های هر عمل — یک‌بار محاسبه و کش می‌شود */
const LEVELS_BY_ACTION: HabitLevel[][] = ACTIONS.map((act) => {
  const sorted = sortedMeasures(act.m);
  const n = sorted.length;
  return sorted.map((m, i) => {
    const title = measureTitle(act.a, m);
    const p = positionLevel(i, n);
    return {
      measure: measureLabel(m),
      title,
      difficulty: { label: DIFFICULTY_LABELS[p], level: p },
    };
  });
});

/** گرفتن عادت از شناسه (۱ تا TOTAL_HABITS) */
export function getHabit(id: number): Habit {
  const safeId = Math.min(Math.max(1, Math.floor(id)), TOTAL_HABITS);
  const idx = safeId - 1;
  const action = ACTIONS[idx];
  const category = CATEGORIES.find((c) => c.id === action.cat)!;
  const levels = LEVELS_BY_ACTION[idx];
  const first = levels[0];
  const last = levels[levels.length - 1];

  const summary = `${faNum(levels.length)} سطح دارد؛ از «${first.measure}» شروع کن و تا «${last.measure}» جلو برو.`;
  const description = buildDescription({
    seed: safeId,
    action: action.a,
    firstLevelTitle: first.title,
    lastLevelTitle: last.title,
    levelCount: levels.length,
    requiredDays: LEVEL_REQUIRED_DAYS,
    catId: category.id,
  });
  const benefit = `با تداوم در این عادت ${category.benefit}.`;

  return {
    id: safeId,
    category,
    action: action.a,
    title: action.a,
    summary,
    description,
    benefit,
    levels,
  };
}

/** سطح درخواستی یک عادت؛ نامعتبر → سطح ۱ (آسان‌ترین) */
export function getLevel(habit: Habit, levelIdx: number | undefined): HabitLevel {
  if (
    levelIdx === undefined ||
    !Number.isInteger(levelIdx) ||
    levelIdx < 0 ||
    levelIdx >= habit.levels.length
  ) {
    return habit.levels[0];
  }
  return habit.levels[levelIdx];
}

/** تعداد عادت‌های یک دسته */
export function categoryHabitCount(catId: string): number {
  const [firstAction, lastAction] = CATEGORY_ACTION_RANGES[catId];
  return lastAction - firstAction + 1;
}

/** تعداد سطح‌های یک دسته */
export function categoryLevelCount(catId: string): number {
  const [firstAction, lastAction] = CATEGORY_ACTION_RANGES[catId];
  let sum = 0;
  for (let i = firstAction; i <= lastAction; i++) sum += ACTIONS[i].m.length;
  return sum;
}

/** نگاشت دسته → بازه ایندکس عمل‌ها (عمل‌ها به ترتیب دسته‌ها مرتب شده‌اند) */
export const CATEGORY_ACTION_RANGES: Record<string, [number, number]> = (() => {
  const ranges: Record<string, [number, number]> = {};
  for (const cat of CATEGORIES) {
    const first = ACTIONS.findIndex((act) => act.cat === cat.id);
    let last = first;
    for (let i = ACTIONS.length - 1; i >= 0; i--) {
      if (ACTIONS[i].cat === cat.id) { last = i; break; }
    }
    ranges[cat.id] = [first, last];
  }
  return ranges;
})();

/**
 * لیست عادت‌های یک دسته برای صفحه کاوش — هر عمل فقط یک‌بار.
 */
export function listCategoryHabits(
  catId: string,
  page: number,
  perPage: number
): { habits: Habit[]; totalEntries: number; totalPages: number } {
  const [firstAction, lastAction] = CATEGORY_ACTION_RANGES[catId];
  const totalEntries = lastAction - firstAction + 1;
  const totalPages = Math.max(1, Math.ceil(totalEntries / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const from = (safePage - 1) * perPage;
  const to = Math.min(from + perPage, totalEntries);

  const habits: Habit[] = [];
  for (let j = from; j < to; j++) {
    habits.push(getHabit(firstAction + j + 1));
  }

  return { habits, totalEntries, totalPages };
}

/** عادت‌های مشابه: هم‌دسته‌های مجاور (قطعی) */
export function similarHabits(habit: Habit, count = 3): Habit[] {
  const result: Habit[] = [];
  const seen = new Set<number>([habit.id]);
  const [firstAction, lastAction] =
    CATEGORY_ACTION_RANGES[habit.category.id] ?? [habit.id - 1, habit.id - 1];

  const push = (id: number) => {
    if (result.length >= count) return;
    if (id < firstAction + 1 || id > lastAction + 1 || seen.has(id)) return;
    seen.add(id);
    result.push(getHabit(id));
  };

  // از عمل‌های مجاور در همان دسته، یکی در میان بالا و پایین
  for (let s = 1; s <= Math.ceil(count / 2) + 2; s++) {
    push(habit.id + s);
    push(habit.id - s);
  }
  // اگر دسته کوچک بود، از ابتدای دسته پر کن
  for (let a = firstAction; a <= lastAction && result.length < count; a++) {
    push(a + 1);
  }
  return result.slice(0, count);
}

/** یافتن شناسه‌ی عادت از متن عمل (برای عادت‌های منتخب صفحه اصلی) */
export function findHabitId(actionText: string): number | null {
  const idx = ACTIONS.findIndex((a) => a.a === actionText);
  return idx < 0 ? null : idx + 1;
}

/**
 * نگاشت شناسه‌ی عادت در نسخه‌ی قدیمی موتور به شناسه‌ی جدید.
 * قدیمی: هر عمل LEGACY_SCHEDULE_COUNT عادت داشت؛ جدید: هر عمل یک عادت.
 */
export function habitIdFromLegacy(legacyId: number): number {
  const n = Math.max(1, Math.floor(legacyId));
  if (n <= TOTAL_HABITS) return n;
  const actionIdx = Math.min(Math.floor((n - 1) / LEGACY_SCHEDULE_COUNT), TOTAL_HABITS - 1);
  return actionIdx + 1;
}
