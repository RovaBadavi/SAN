import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Mockup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-xl border border-white/80 bg-card shadow-2xl dark:border-white/10", className)}>{children}</div>;
}
