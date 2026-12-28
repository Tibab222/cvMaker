import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * "today", "tomorrow", "in 3 days", "yesterday", "5 days ago": counted in calendar days,
 * so an interview the day after tomorrow always reads "in 2 days" whatever the time of day.
 */
export function relativeDay(date: Date, now: Date = new Date()): string {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(date) - startOf(now)) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

/** Like `relativeDay`, in weeks, months then years when it is further away: "3 weeks ago", "in 2 months". */
export function relativeDate(date: Date, now: Date = new Date()): string {
  const days = Math.round((date.getTime() - now.getTime()) / 86_400_000);
  const distance = Math.abs(days);
  if (distance < 14) return relativeDay(date, now);
  const [size, unit] = distance < 60 ? [7, "week"] : distance < 730 ? [30.44, "month"] : [365.25, "year"];
  const count = Math.round(distance / Number(size));
  return days > 0 ? `in ${count} ${unit}s` : `${count} ${unit}s ago`;
}

/** 72000 -> "72K", 1250000 -> "1.3M" */
export function compactNumber(value: number): string {
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}
