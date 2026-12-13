/**
 * موتور تولید قطعی عادت‌ها
 * هر شناسه از ۱ تا ۱٬۰۰۰٬۰۰۰ به‌صورت قطعی و یکتا به یک عادت متمایز نگاشت می‌شود.
 * نگاشت: شناسه → (جفت عمل×مقدار، تکرار، زمان، بازه)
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

export const TOTAL_HABITS = 1_000_000;

export interface Habit {
  id: number; // ۱ تا ۱٬۰۰۰٬۰۰۰
  category: CategoryDef;
  action: string;
  measure: string;
  title: string;
  frequency: string;
  time: string;
  duration: string;
  durationDays: number;
  description: string;
  benefit: string;
  difficulty: { label: string; level: 1 | 2 | 3 | 4 };
}

/** تعداد کل جفت‌های (عمل × مقدار) */
export const PAIR_COUNT = ACTIONS.reduce((sum, act) => sum + act.m.length, 0);

/** ظرفیت کل ترکیب‌ها — باید بیشتر از ۱ میلیون باشد */
export const TOTAL_CAPACITY = PAIR_COUNT * FREQUENCIES.length * TIMES.length * DURATIONS.length;

/** جدول شروع هر عمل در فضای جفت‌ها */
const PAIR_OFFSETS: number[] = (() => {
  const offsets: number[] = new Array(ACTIONS.length);
  let acc = 0;
  for (let i = 0; i < ACTIONS.length; i++) {
    offsets[i] = acc;
    acc += ACTIONS[i].m.length;
  }
  return offsets;
})();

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

function measureTitle(actionText: string, measure: Measure): string {
  if (typeof measure === "string") return `${measure} ${actionText}`;
  return measure.t;
}

function measureLabel(measure: Measure): string {
  return typeof measure === "string" ? measure : measure.m;
}

/** تبدیل ارقام فارسی/عربی به لاتین برای تحلیل عدد */
function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

/** امتیاز سختی بر اساس عدد داخل مقدار */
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

const DIFFICULTY_LABELS = ["", "آسان", "متوسط", "چالشی", "حماسی"] as const;

function difficultyLevel(score: number): 1 | 2 | 3 | 4 {
  if (score <= 3) return 1;
  if (score <= 5) return 2;
  if (score <= 7) return 3;
  return 4;
}

/** گرفتن عادت از شناسه (۱ تا ۱٬۰۰۰٬۰۰۰) */
export function getHabit(id: number): Habit {
  const safeId = Math.min(Math.max(1, Math.floor(id)), TOTAL_HABITS);
  const idx = safeId - 1;
  const p = idx % PAIR_COUNT;
  const r = Math.floor(idx / PAIR_COUNT);

  const freqIdx = r % FREQUENCIES.length;
  const timeIdx = Math.floor(r / FREQUENCIES.length) % TIMES.length;
  const durIdx = Math.floor(r / (FREQUENCIES.length * TIMES.length)) % DURATIONS.length;

  // یافتن عمل مربوط به جفت p
  let actionIdx = 0;
  for (let i = ACTIONS.length - 1; i >= 0; i--) {
    if (PAIR_OFFSETS[i] <= p) { actionIdx = i; break; }
  }
  const action = ACTIONS[actionIdx];
  const measureItem = action.m[p - PAIR_OFFSETS[actionIdx]];
  const category = CATEGORIES.find((c) => c.id === action.cat)!;

  const title = measureTitle(action.a, measureItem);
  const measure = measureLabel(measureItem);
  const frequency = FREQUENCIES[freqIdx];
  const duration = DURATIONS[durIdx];

  const score = frequency.w + duration.w + measureBoost(title);
  const level = difficultyLevel(score);

  const description = `${frequency.t}، ${TIMES[timeIdx]}، ${title} ${duration.t}.`;
  const benefit = `با تداوم در این عادت ${category.benefit}.`;

  return {
    id: safeId,
    category,
    action: action.a,
    measure,
    title,
    frequency: frequency.t,
    time: TIMES[timeIdx],
    duration: duration.t,
    durationDays: duration.d,
    description,
    benefit,
    difficulty: { label: DIFFICULTY_LABELS[level], level },
  };
}

/** جفت‌های یک دسته: بازه [شروع, تعداد) در فضای جفت‌ها */
export function categoryPairRange(catId: string): [number, number] {
  const [firstAction, lastAction] = CATEGORY_ACTION_RANGES[catId];
  const start = PAIR_OFFSETS[firstAction];
  const end = PAIR_OFFSETS[lastAction] + ACTIONS[lastAction].m.length;
  return [start, end - start];
}

/**
 * لیست عادت‌ها برای صفحه کاوش.
 * جفت‌های هر دسته به‌صورت درهم‌تنیده مرتب می‌شوند تا هر صفحه، عمل‌های متنوعی نشان دهد؛
 * انتخاب چرخش (تکرار، زمان، بازه) هم کاملاً قطعی است.
 */
export function listCategoryHabits(
  catId: string,
  page: number,
  perPage: number
): { habits: Habit[]; totalPairs: number; totalPages: number } {
  const [start, count] = categoryPairRange(catId);
  void start;
  const totalPages = Math.ceil(count / perPage);
  const safePage = Math.min(Math.max(1, page), totalPages);

  // مرتب‌سازی درهم‌تنیده: اولین مقدارِ همه عمل‌ها، سپس دومین مقدارِ همه عمل‌ها و ...
  const interleaved: number[] = [];
  const [firstAction, lastAction] = CATEGORY_ACTION_RANGES[catId];
  const actionIdxs: number[] = [];
  for (let i = firstAction; i <= lastAction; i++) actionIdxs.push(i);
  const maxMeasures = Math.max(...actionIdxs.map((i) => ACTIONS[i].m.length));
  for (let mIdx = 0; mIdx < maxMeasures; mIdx++) {
    for (const ai of actionIdxs) {
      if (mIdx < ACTIONS[ai].m.length) interleaved.push(PAIR_OFFSETS[ai] + mIdx);
    }
  }

  const from = (safePage - 1) * perPage;
  const to = Math.min(from + perPage, interleaved.length);

  const habits: Habit[] = [];
  for (let j = from; j < to; j++) {
    const p = interleaved[j];
    // تعداد چرخش‌های معتبر برای این جفت تا سقف ۱ میلیون عادت
    const kMax = Math.floor((TOTAL_HABITS - 1 - p) / PAIR_COUNT) + 1;
    const k = (p * 13 + safePage * 7919 + p * p * 7) % Math.max(1, kMax);
    const idx = p + k * PAIR_COUNT;
    habits.push(getHabit(idx + 1));
  }

  return { habits, totalPairs: count, totalPages };
}

/** عادت‌های مشابه: همان عمل با مقدار یا برنامه زمانی دیگر */
export function similarHabits(habit: Habit, count = 4): Habit[] {
  const result: Habit[] = [];
  const seen = new Set<number>([habit.id]);
  const base = habit.id - 1;

  const push = (idx: number) => {
    if (result.length >= count) return;
    if (idx < 0 || idx >= TOTAL_HABITS) return;
    const id = idx + 1;
    if (seen.has(id)) return;
    seen.add(id);
    result.push(getHabit(id));
  };

  // همان عمل با مقدارهای دیگر (جفت‌های مجاور)
  for (let s = 1; s <= 8; s++) {
    push(base + s);
    push(base - s);
  }
  // همان مقدار با برنامه زمانی دیگر (چرخش‌های بعدی)
  for (let k = 1; k <= 8 && result.length < count; k++) {
    push(base + k * PAIR_COUNT);
  }
  return result.slice(0, count);
}

/** جستجوی شناسه یک ترکیب مشخص (برای عادت‌های منتخب صفحه اصلی) */
export function findHabitId(
  actionText: string,
  measureTitleText: string,
  freqIdx: number,
  timeIdx: number,
  durIdx: number
): number | null {
  for (let i = 0; i < ACTIONS.length; i++) {
    if (ACTIONS[i].a !== actionText) continue;
    for (let j = 0; j < ACTIONS[i].m.length; j++) {
      if (measureTitle(ACTIONS[i].a, ACTIONS[i].m[j]) === measureTitleText) {
        const p = PAIR_OFFSETS[i] + j;
        const r = freqIdx + timeIdx * FREQUENCIES.length + durIdx * FREQUENCIES.length * TIMES.length;
        const idx = p + r * PAIR_COUNT;
        if (idx < TOTAL_HABITS) return idx + 1;
        return null;
      }
    }
  }
  return null;
}
