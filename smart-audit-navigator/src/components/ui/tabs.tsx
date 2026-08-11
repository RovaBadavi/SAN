import * as React from "react";
import { cn } from "@/lib/utils";

export function Tabs({ value, onValueChange, children, className }: { value: string; onValueChange: (value: string) => void; children: React.ReactNode; className?: string }) {
  return <div className={className}>{React.Children.map(children, (child) => React.isValidElement(child) ? React.cloneElement(child as React.ReactElement<any>, { activeValue: value, onValueChange }) : child)}</div>;
}

export function TabsList({ children, className, activeValue, onValueChange }: { children: React.ReactNode; className?: string; activeValue?: string; onValueChange?: (value: string) => void }) {
  return <div className={cn("inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1", className)}>{React.Children.map(children, (child) => React.isValidElement(child) ? React.cloneElement(child as React.ReactElement<any>, { activeValue, onValueChange }) : child)}</div>;
}

export function TabsTrigger({ value, children, activeValue, onValueChange, className }: { value: string; children: React.ReactNode; activeValue?: string; onValueChange?: (value: string) => void; className?: string }) {
  const active = value === activeValue;
  return <button type="button" onClick={() => onValueChange?.(value)} className={cn("whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition", active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground", className)}>{children}</button>;
}

export function TabsContent({ value, activeValue, children, className }: { value: string; activeValue?: string; children: React.ReactNode; className?: string }) {
  if (value !== activeValue) return null;
  return <div className={cn("mt-4", className)}>{children}</div>;
}
