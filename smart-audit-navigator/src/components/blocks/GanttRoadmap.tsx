import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RoadmapCandidate } from "@/types";
import { getGanttPosition } from "@/services/roadmapService";
import { PriorityBadge } from "./shared";

export default function GanttRoadmap({ items, compact = false }: { items: RoadmapCandidate[]; compact?: boolean }) {
  const labels = ["0–30d", "31–60d", "61–90d", "3–4m", "5–6m", "7–9m", "10–12m", "365d+"];
  return (
    <div className="compact-scrollbar overflow-x-auto rounded-lg border bg-card">
      <div className={cn("min-w-[900px]", compact ? "text-[0.68rem]" : "text-xs")}>
        <div className="grid grid-cols-[240px_repeat(8,minmax(72px,1fr))] border-b bg-muted/45">
          <div className={cn("border-r font-semibold", compact ? "px-2 py-1.5" : "px-3 py-2.5")}>Initiative</div>
          {labels.map((label) => <div key={label} className={cn("border-r text-center font-semibold text-muted-foreground last:border-r-0", compact ? "px-1 py-1.5" : "px-2 py-2.5")}>{label}</div>)}
        </div>
        {items.map((item) => {
          const position = getGanttPosition(item.horizon);
          return (
            <div key={item.id} className={cn("grid grid-cols-[240px_repeat(8,minmax(72px,1fr))] border-b last:border-b-0", compact ? "min-h-[38px]" : "min-h-[52px]")}>
              <div className={cn("flex min-w-0 items-center gap-2 border-r", compact ? "px-2 py-1.5" : "px-3 py-2")}><div className="min-w-0"><p className="truncate font-semibold" title={item.initiative}>{item.initiative}</p>{compact ? null : <div className="mt-1 flex items-center gap-1.5"><Badge variant="outline" className="max-w-[105px] truncate">{item.category}</Badge><PriorityBadge priority={item.priority} /></div>}</div></div>
              <div className="relative col-span-8 grid grid-cols-8">
                {labels.map((label) => <div key={label} className="border-r last:border-r-0" />)}
                <div className={cn("absolute self-center overflow-hidden rounded-md bg-primary text-primary-foreground shadow-sm", compact ? "h-5 px-2 py-0.5" : "h-7 px-2.5 py-1.5")} style={{ left: `calc(${position.start} * 12.5% + 4px)`, width: `calc(${position.span} * 12.5% - 8px)`, top: "50%", transform: "translateY(-50%)" }}><span className="block truncate font-semibold">{item.status}</span></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
