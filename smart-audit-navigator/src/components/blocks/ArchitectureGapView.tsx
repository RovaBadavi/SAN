import { AlertTriangle, Boxes } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getArchitectureGapsForAssessment } from "@/services/architectureMappingService";
import { getArchitectureProfile } from "@/services/architectureService";

export default function ArchitectureGapView({ assessmentId, profileId, acceptedOnly = false, compact = false }: { assessmentId: string; profileId?: string; acceptedOnly?: boolean; compact?: boolean }) {
  const gaps = getArchitectureGapsForAssessment(assessmentId, acceptedOnly);
  const profile = getArchitectureProfile(profileId);
  return (
    <Card className="overflow-hidden border-t-2 border-t-cyan-600"><CardHeader className="bg-cyan-50/65 pb-3 dark:bg-cyan-950/20"><div className="flex items-center justify-between"><CardTitle className="flex items-center gap-2"><Boxes className="h-4 w-4 text-cyan-700" />Architecture gaps</CardTitle><Badge variant={gaps.length ? "warning" : "success"}>{gaps.length}</Badge></div></CardHeader><CardContent className="space-y-2 pt-4">{gaps.length ? gaps.map((gap) => { const element = profile?.elements.find((item) => item.id === gap.clientElementId); return <div key={gap.id} className="rounded-lg border bg-card p-3"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold">{element?.name ?? "Architecture capability"}</p><p className="mt-1 text-[0.7rem] text-muted-foreground">{element?.layer ?? "Layer requires validation"}{gap.sourceQuestionCode ? ` · Question ${gap.sourceQuestionCode}` : ""}</p></div><Badge variant={gap.reviewState === "Accepted" || gap.reviewState === "Edited" ? "success" : gap.reviewState === "Rejected" ? "danger" : "warning"}>{gap.reviewState}</Badge></div><p className={`mt-2 text-xs leading-5 text-muted-foreground ${compact ? "line-clamp-2" : ""}`}>{gap.gapDescription || gap.status}</p>{!compact && gap.targetStateDirection ? <p className="mt-2 rounded-lg bg-cyan-50/60 p-2 text-[0.72rem] leading-5 text-cyan-900 dark:bg-cyan-950/25 dark:text-cyan-200">Target-state direction: {gap.targetStateDirection}</p> : null}</div>; }) : <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-xs text-muted-foreground"><AlertTriangle className="h-4 w-4" />No architecture gap currently matches this view.</div>}</CardContent></Card>
  );
}
