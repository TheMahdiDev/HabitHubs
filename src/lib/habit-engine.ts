/**
 * موتور تولید قطعی عادت‌ها
 * هر شناسه به‌صورت قطعی و یکتا به یک «عادت» نگاشت می‌شود:
 * عادت = عمل × تکرار × زمان × بازه، و هر عادت چند «سطح» دارد
 * (سطح‌ها همان مقدارهای آن عمل‌اند که از آسان به سخت مرتب می‌شوند).
 * مثال: «دیتاکس روزانه» یک عادت است با سطح‌های ۳۰ دقیقه، ۱ ساعت، ۲ ساعت و نیم‌روز.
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

/** تعداد برنامه‌های زمانی برای هر عمل */
export const SCHEDULE_COUNT = FREQUENCIES.length * TIMES.length * DURATIONS.length;

/** تعداد کل عادت‌ها (هر عادت = عمل × برنامه‌ی زمانی) */
export const TOTAL_HABITS = ACTIONS.length * SCHEDULE_COUNT;

/** تعداد کل سطح‌ها (مقدارها) در کل پایگاه */
export const LEVEL_COUNT = ACTIONS.reduce((sum, act) => sum + act.m.length, 0);

/** تعداد کل ترکیب‌های (سطح × برنامه‌ی زمانی) */
export const TOTAL_COMBOS = LEVEL_COUNT * SCHEDULE_COUNT;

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
  levels: HabitLevel[]; // مرتب از آسان‌ترین به سخت‌ترین
  defaultLevel: number; // ایندکس سطح پیش‌فرض (میانه)
  frequency: string;
  time: string;
  duration: string;
  durationDays: number;
  difficulty: { label: string; level: 1 | 2 | 3 | 4 }; // دشواری کل برنامه با سطح پیش‌فرض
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
 * دقیقه/ساعت به دقیقه و کیلومتر/متر/قدم به متر تبدیل می‌شود؛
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
    // واحد زمان به ثانیه تبدیل می‌شود تا سطح‌ها درست مرتب شوند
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

/** امتیاز سختی بر اساس عدد داخل متن سطح (برای برچسب کل برنامه) */
function measureBoost(measureText: string): number {
  const latin = toLatinDigits(measureText);
  const numMatch = latin.match(/\d+/);
  let boost = 0;
  if (numMatch) {
    const n = parseInt(numMatch[0], 10);
    if (n >= 100) boost += 2;
    else if (n >= 20) boost += 1;
    if (/ساعت|اشتراک|فصل|کتاب/.test(measureText) && n >= 1) boost += 1;
  }
  if (/تمام|کامل|صفر|همیشه|همه/.test(measureText)) boost += 1;
  return Math.min(boost, 2);
}

function difficultyLevel(score: number): 1 | 2 | 3 | 4 {
  if (score <= 3) return 1;
  if (score <= 5) return 2;
  if (score <= 7) return 3;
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
  const actionIdx = Math.floor(idx / SCHEDULE_COUNT);
  const r = idx % SCHEDULE_COUNT;

  const freqIdx = r % FREQUENCIES.length;
  const timeIdx = Math.floor(r / FREQUENCIES.length) % TIMES.length;
  const durIdx = Math.floor(r / (FREQUENCIES.length * TIMES.length));

  const action = ACTIONS[actionIdx];
  const category = CATEGORIES.find((c) => c.id === action.cat)!;
  const levels = LEVELS_BY_ACTION[actionIdx];
  const defaultLevel = Math.floor((levels.length - 1) / 2);
  const frequency = FREQUENCIES[freqIdx];
  const duration = DURATIONS[durIdx];

  const title = action.a;
  const summary = `${frequency.t}، ${TIMES[timeIdx]}، ${levels[defaultLevel].title} ${duration.t}.`;
  const description = buildDescription({
    seed: safeId,
    action: action.a,
    levelTitle: levels[defaultLevel].title,
    frequency: frequency.t,
    time: TIMES[timeIdx],
    timeIdx,
    duration: duration.t,
    durationDays: duration.d,
    catId: category.id,
  });
  const benefit = `با تداوم در این عادت ${category.benefit}.`;
  const score = frequency.w + duration.w + measureBoost(levels[defaultLevel].title);
  const level = difficultyLevel(score);

  return {
    id: safeId,
    category,
    action: action.a,
    title,
    summary,
    description,
    benefit,
    levels,
    defaultLevel,
    frequency: frequency.t,
    time: TIMES[timeIdx],
    duration: duration.t,
    durationDays: duration.d,
    difficulty: { label: DIFFICULTY_LABELS[level], level },
  };
}

/** سطح پیش‌فرض یا سطح درخواستی یک عادت */
export function getLevel(habit: Habit, levelIdx: number | undefined): HabitLevel {
  if (
    levelIdx === undefined ||
    !Number.isInteger(levelIdx) ||
    levelIdx < 0 ||
    levelIdx >= habit.levels.length
  ) {
    return habit.levels[habit.defaultLevel];
  }
  return habit.levels[levelIdx];
}

/** بازه‌ی شناسه‌های عادت‌های یک دسته: [شناسه شروع, تعداد] */
export function categoryHabitRange(catId: string): [number, number] {
  const [firstAction, lastAction] = CATEGORY_ACTION_RANGES[catId];
  const start = firstAction * SCHEDULE_COUNT + 1;
  const count = (lastAction - firstAction + 1) * SCHEDULE_COUNT;
  return [start, count];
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
 * لیست عادت‌ها برای صفحه کاوش.
 * هر عمل چند «گردش» برنامه‌ی زمانی نمونه‌گیری‌شده دارد و در هر صفحه
 * عمل‌های متنوع کنار هم می‌آیند؛ انتخاب‌ها کاملاً قطعی است.
 */
export function listCategoryHabits(
  catId: string,
  page: number,
  perPage: number
): { habits: Habit[]; totalEntries: number; totalPages: number } {
  const [firstAction, lastAction] = CATEGORY_ACTION_RANGES[catId];
  const actionsCount = lastAction - firstAction + 1;
  const ROTATIONS = 12; // برنامه‌های زمانی نمونه برای هر عمل
  const totalEntries = actionsCount * ROTATIONS;
  const totalPages = Math.max(1, Math.ceil(totalEntries / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const from = (safePage - 1) * perPage;
  const to = Math.min(from + perPage, totalEntries);

  const habits: Habit[] = [];
  for (let j = from; j < to; j++) {
    const rot = Math.floor(j / actionsCount);
    const actionIdx = firstAction + (j % actionsCount);
    const k = (actionIdx * 131 + rot * 727 + 61) % SCHEDULE_COUNT;
    habits.push(getHabit(actionIdx * SCHEDULE_COUNT + k + 1));
  }

  return { habits, totalEntries, totalPages };
}

/** عادت‌های مشابه: همان عمل با برنامه‌ی زمانی دیگر + هم‌دسته‌ها با همان برنامه */
export function similarHabits(habit: Habit, count = 4): Habit[] {
  const result: Habit[] = [];
  const seen = new Set<number>([habit.id]);
  const base = habit.id - 1;
  const actionIdx = Math.floor(base / SCHEDULE_COUNT);
  const r = base % SCHEDULE_COUNT;
  const [firstAction, lastAction] =
    CATEGORY_ACTION_RANGES[habit.category.id] ?? [actionIdx, actionIdx];

  const push = (id: number) => {
    if (result.length >= count) return;
    if (id < 1 || id > TOTAL_HABITS || seen.has(id)) return;
    seen.add(id);
    result.push(getHabit(id));
  };

  // همان عمل با برنامه‌ی زمانی دیگر
  for (let k = 1; k <= 8; k++) {
    push(actionIdx * SCHEDULE_COUNT + ((r + k * 97) % SCHEDULE_COUNT) + 1);
  }
  // هم‌دسته‌ها با همان برنامه‌ی زمانی
  for (let s = 1; s <= 4 && result.length < count; s++) {
    const up = Math.min(lastAction, actionIdx + s);
    const down = Math.max(firstAction, actionIdx - s);
    push(up * SCHEDULE_COUNT + r + 1);
    push(down * SCHEDULE_COUNT + r + 1);
  }
  return result.slice(0, count);
}

/** جستجوی شناسه یک ترکیب مشخص (برای عادت‌های منتخب صفحه اصلی) */
export function findHabitId(
  actionText: string,
  freqIdx: number,
  timeIdx: number,
  durIdx: number
): number | null {
  const actionIdx = ACTIONS.findIndex((a) => a.a === actionText);
  if (actionIdx < 0) return null;
  const r =
    freqIdx + timeIdx * FREQUENCIES.length + durIdx * FREQUENCIES.length * TIMES.length;
  return actionIdx * SCHEDULE_COUNT + r + 1;
}
