import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Priority } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "san") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function truncate(value: string, max = 110) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function debounce<T extends (...args: any[]) => void>(fn: T, delay = 180) {
  let timer: number | undefined;
  return (...args: Parameters<T>) => {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
}

export function formatPriorityLabel(priority: Priority | string) {
  const normalized = String(priority).trim().toLowerCase();
  if (normalized === "high" || normalized === "high priority") return "High priority";
  if (normalized === "low" || normalized === "low priority") return "Low priority";
  return "Medium priority";
}

export const priorityOptions: Array<{ value: Priority; label: string }> = [
  { value: "High", label: "High priority" },
  { value: "Medium", label: "Medium priority" },
  { value: "Low", label: "Low priority" },
];

export function formatAED(value: number) {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatAEDCompact(value: number) {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  if (safe >= 1_000_000_000) return `AED ${(safe / 1_000_000_000).toFixed(safe >= 10_000_000_000 ? 0 : 1).replace(/\.0$/, "")}B`;
  if (safe >= 1_000_000) return `AED ${(safe / 1_000_000).toFixed(safe >= 10_000_000 ? 1 : 1).replace(/\.0$/, "")}M`;
  if (safe >= 1_000) return `AED ${(safe / 1_000).toFixed(safe >= 100_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return `AED ${Math.round(safe)}`;
}
