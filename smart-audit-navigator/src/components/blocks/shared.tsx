import type { ComponentProps, ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn, formatPriorityLabel } from "@/lib/utils";
import { navigate } from "@/lib/navigation";
import type { EngagementStatus, Priority, ReviewState } from "@/types";

export function PageHeader({
  kicker,
  title,
  description,
  actions,
  back,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: { label: string; route: string };
}) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
      <div className="min-w-0">
        {back ? (
          <button type="button" onClick={() => navigate(back.route)} className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition hover:text-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> {back.label}
          </button>
        ) : null}
        {kicker ? <p className="section-kicker">{kicker}</p> : null}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="no-print flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function MotionCard({ children, className, delay = 0, ...props }: ComponentProps<typeof Card> & { delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay }} whileHover={{ y: -2 }}>
      <Card className={cn("h-full transition-shadow hover:shadow-soft", className)} {...props}>{children}</Card>
    </motion.div>
  );
}

export function StatusBadge({ status }: { status: EngagementStatus | string }) {
  const variant = status === "Completed" || status === "Handed Over" || status === "Accepted" || status === "Ready"
    ? "success"
    : status === "High Risk" || status === "Rejected"
      ? "danger"
      : status === "In Progress" || status === "Report Ready" || status === "Submitted" || status === "Edited"
        ? "info"
        : status === "Pending review" || status === "Draft"
          ? "warning"
          : "outline";
  return <Badge variant={variant}>{status}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge variant={priority === "High" ? "danger" : priority === "Medium" ? "warning" : "secondary"}>{formatPriorityLabel(priority)}</Badge>;
}

export function ReviewBadge({ state }: { state: ReviewState }) {
  return <StatusBadge status={state} />;
}

export function ProgressBar({ value, label, compact = false }: { value: number; label?: string; compact?: boolean }) {
  return (
    <div>
      {label ? <div className="mb-1 flex items-center justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="font-semibold">{Math.round(value)}%</span></div> : null}
      <div className={cn("overflow-hidden rounded-full bg-muted", compact ? "h-1.5" : "h-2")}>
        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({ title, description, actions, icon }: { title: string; description: string; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <Card className="border-dashed p-8 text-center shadow-none">
      {icon ? <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-primary">{icon}</div> : null}
      <h3 className="font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">{description}</p>
      {actions ? <div className="mt-4 flex flex-wrap justify-center gap-2">{actions}</div> : null}
    </Card>
  );
}

export function ActionCard({
  icon,
  title,
  description,
  route,
  badge,
  accent = "emerald",
}: {
  icon: ReactNode;
  title: string;
  description: string;
  route: string;
  badge?: string;
  accent?: "emerald" | "blue" | "amber" | "violet" | "rose" | "slate";
}) {
  const accentClasses = {
    emerald: "border-t-emerald-500 bg-emerald-50/45 dark:bg-emerald-950/20 [&_.action-icon]:bg-emerald-100 [&_.action-icon]:text-emerald-700 dark:[&_.action-icon]:bg-emerald-950/70 dark:[&_.action-icon]:text-emerald-300",
    blue: "border-t-blue-500 bg-blue-50/45 dark:bg-blue-950/20 [&_.action-icon]:bg-blue-100 [&_.action-icon]:text-blue-700 dark:[&_.action-icon]:bg-blue-950/70 dark:[&_.action-icon]:text-blue-300",
    amber: "border-t-amber-500 bg-amber-50/45 dark:bg-amber-950/20 [&_.action-icon]:bg-amber-100 [&_.action-icon]:text-amber-700 dark:[&_.action-icon]:bg-amber-950/70 dark:[&_.action-icon]:text-amber-300",
    violet: "border-t-violet-500 bg-violet-50/45 dark:bg-violet-950/20 [&_.action-icon]:bg-violet-100 [&_.action-icon]:text-violet-700 dark:[&_.action-icon]:bg-violet-950/70 dark:[&_.action-icon]:text-violet-300",
    rose: "border-t-rose-500 bg-rose-50/45 dark:bg-rose-950/20 [&_.action-icon]:bg-rose-100 [&_.action-icon]:text-rose-700 dark:[&_.action-icon]:bg-rose-950/70 dark:[&_.action-icon]:text-rose-300",
    slate: "border-t-slate-500 bg-slate-50/55 dark:bg-slate-900/35 [&_.action-icon]:bg-slate-200 [&_.action-icon]:text-slate-700 dark:[&_.action-icon]:bg-slate-800 dark:[&_.action-icon]:text-slate-200",
  } as const;

  return (
    <button
      type="button"
      onClick={() => navigate(route)}
      className={cn(
        "group flex w-full cursor-pointer items-start gap-3 rounded-xl border border-t-2 p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring",
        accentClasses[accent],
      )}
    >
      <span className="action-icon mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2"><span className="font-semibold">{title}</span>{badge ? <Badge variant="secondary">{badge}</Badge> : null}</span>
        <span className="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span>
      </span>
      <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
    </button>
  );
}

export function NotFound({ title = "Record not found", route = "#/engagements" }: { title?: string; route?: string }) {
  return (
    <div className="page-shell">
      <EmptyState title={title} description="The requested local record is not available in this browser workspace." actions={<Button onClick={() => navigate(route)}>Open Engagements</Button>} />
    </div>
  );
}
