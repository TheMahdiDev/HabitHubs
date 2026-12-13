import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Convert any number to Persian digits */
export function fa(n: number | string): string {
  const faDigits = "۰۱۲۳۴۵۶۷۸۹";
  return String(n).replace(/\d/g, (d) => faDigits[Number(d)]);
}

/** Format a number with thousand separators in Persian */
export function faNum(n: number): string {
  return fa(n.toLocaleString("en-US"));
}
