import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatAEDCompact } from "@/lib/utils";
import type { CommercialRecord } from "@/types";
import { getCommercialStageMetrics } from "@/services/commercialService";

export default function CommercialValueFlow({ records, period }: { records: CommercialRecord[]; period: string }) {
  const metrics = getCommercialStageMetrics(records);
  const stages = [
    { label: "Offers Submitted", value: metrics.Submitted, retained: 1 },
    { label: "Offers Transferred", value: metrics.Transferred, retained: metrics.Submitted.value ? metrics.Transferred.value / metrics.Submitted.value : 0 },
    { label: "Opportunities Translated", value: metrics.Translated, retained: metrics.Transferred.value ? metrics.Translated.value / metrics.Transferred.value : 0 },
  ];
  return (
    <div className="overflow-hidden rounded-xl border border-teal-200/80 bg-white/82 dark:border-teal-900/60 dark:bg-card/80">
      <div className="flex items-center justify-between border-b border-teal-200/70 bg-teal-100/75 px-3 py-2.5 dark:border-teal-900/60 dark:bg-teal-950/45"><div><p className="text-sm font-semibold">Commercial Value Flow</p><p className="mt-0.5 text-[0.68rem] text-muted-foreground">Monetary value retained through commercial stages</p></div><Badge variant="outline">{period}</Badge></div>
      <div className="grid gap-2 p-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
        {stages.map((stage, index) => <div key={stage.label} className="contents"><div className={`rounded-lg border p-3 ${index === 0 ? "bg-emerald-50/65 dark:bg-emerald-950/25" : index === 1 ? "bg-teal-50/65 dark:bg-teal-950/25" : "bg-blue-50/65 dark:bg-blue-950/25"}`}><div className="flex items-start justify-between gap-2"><div><p className="text-[0.68rem] font-semibold uppercase tracking-wide text-muted-foreground">{stage.label}</p><p className="mt-1 text-lg font-semibold">{formatAEDCompact(stage.value.value)}</p></div>{stage.retained >= 0.65 ? <TrendingUp className="h-4 w-4 text-emerald-600" /> : <TrendingDown className="h-4 w-4 text-amber-600" />}</div><div className="mt-2 flex items-center justify-between text-[0.68rem]"><span>{stage.value.count} commercial record{stage.value.count === 1 ? "" : "s"}</span><span className="font-semibold">{index === 0 ? "100% base" : `${Math.round(stage.retained * 100)}% retained`}</span></div></div>{index < stages.length - 1 ? <ArrowRight className="mx-auto hidden h-4 w-4 text-teal-700 md:block" /> : null}</div>)}
      </div>
    </div>
  );
}
