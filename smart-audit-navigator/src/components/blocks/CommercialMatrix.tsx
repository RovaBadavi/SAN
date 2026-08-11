import { ArrowUpRight, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatAEDCompact } from "@/lib/utils";
import { navigate } from "@/lib/navigation";
import type { CommercialRecord, CommercialStage } from "@/types";
import { getCommercialMatrix } from "@/services/commercialService";

const stages: Array<{ stage: CommercialStage; label: string; key: "submitted" | "transferred" | "translated" }> = [
  { stage: "Submitted", label: "Offers Submitted", key: "submitted" },
  { stage: "Transferred", label: "Offers Transferred", key: "transferred" },
  { stage: "Translated", label: "Opportunities Translated", key: "translated" },
];

const conversionLabel = (rate: number) => rate >= 0.65 ? "Strong" : rate >= 0.35 ? "Developing" : "Early";

export default function CommercialMatrix({ records }: { records: CommercialRecord[] }) {
  const matrix = getCommercialMatrix(records);
  const open = (sector: string, stage?: CommercialStage) => navigate(`#/engagements?sector=${encodeURIComponent(sector)}${stage ? `&commercialStage=${encodeURIComponent(stage)}` : ""}`);
  return (
    <div className="overflow-hidden rounded-xl border border-emerald-200/80 bg-white/82 dark:border-emerald-900/60 dark:bg-card/80">
      <div className="flex items-center justify-between border-b border-emerald-200/70 bg-emerald-100/75 px-3 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/45">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold"><Building2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />Commercial Matrix</p>
          <p className="mt-0.5 text-[0.68rem] text-muted-foreground">Cumulative commercial value by sector and stage</p>
        </div>
        <Badge variant="secondary">AED</Badge>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[860px]">
          <div className="grid grid-cols-[86px_repeat(3,minmax(125px,1fr))_105px_115px] border-b bg-muted/20 text-[0.64rem] font-semibold uppercase tracking-wide text-muted-foreground">
            <div className="px-3 py-2">Sector</div>
            {stages.map((item) => <div key={item.stage} className="border-l px-3 py-2">{item.label}</div>)}
            <div className="border-l px-3 py-2">Conversion</div>
            <div className="border-l px-3 py-2">Total pipeline</div>
          </div>
          {matrix.map((row) => (
            <div key={row.sector} className="grid grid-cols-[86px_repeat(3,minmax(125px,1fr))_105px_115px] border-b last:border-b-0">
              <button type="button" onClick={() => open(row.sector)} className="group flex items-center justify-between px-3 py-2.5 text-left text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/25">
                <span>{row.sector}</span><ArrowUpRight className="h-3 w-3 opacity-50 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
              {stages.map((stage) => {
                const value = row[stage.key];
                return (
                  <button key={stage.stage} type="button" onClick={() => open(row.sector, stage.stage)} className="border-l px-3 py-2 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-950/25">
                    <span className="block text-xs font-semibold">{formatAEDCompact(value.value)}</span>
                    <span className="mt-0.5 block text-[0.64rem] text-muted-foreground">{value.count} record{value.count === 1 ? "" : "s"}</span>
                  </button>
                );
              })}
              <button type="button" onClick={() => open(row.sector, "Translated")} className="border-l px-3 py-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/25">
                <span className="block text-xs font-semibold">{Math.round(row.conversionRate * 100)}%</span>
                <span className="mt-0.5 block text-[0.64rem] text-muted-foreground">{conversionLabel(row.conversionRate)}</span>
              </button>
              <button type="button" onClick={() => open(row.sector)} className="border-l px-3 py-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/25">
                <span className="block text-xs font-semibold">{formatAEDCompact(row.pipelineValue)}</span>
                <span className="mt-0.5 block text-[0.64rem] text-muted-foreground">Submitted base</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
