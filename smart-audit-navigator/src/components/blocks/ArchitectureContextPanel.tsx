import { Boxes, Link2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Assessment, AssessmentQuestion } from "@/types";
import { getArchitectureProfile, getReferenceArchitecture } from "@/services/architectureService";

export default function ArchitectureContextPanel({
  assessment,
  question,
  onChange,
}: {
  assessment: Assessment;
  question: AssessmentQuestion;
  onChange: (patch: Partial<AssessmentQuestion>) => void;
}) {
  const profile = getArchitectureProfile(assessment.architectureProfileId);
  const reference = getReferenceArchitecture(assessment.referenceArchitectureId);
  const relevant = profile?.elements.filter((element) => !question.architectureTags?.length || question.architectureTags.includes(element.layer)) ?? [];
  const linked = new Set(question.linkedArchitectureElementIds ?? []);

  const toggle = (id: string) => {
    const next = new Set(linked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({ linkedArchitectureElementIds: [...next] });
  };

  return (
    <Card className="overflow-hidden border-cyan-200/80 shadow-none dark:border-cyan-900/60">
      <CardHeader className="bg-cyan-50/65 pb-3 dark:bg-cyan-950/20"><div className="flex items-center justify-between gap-3"><div><CardTitle className="flex items-center gap-2 text-sm"><Boxes className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />Architecture context</CardTitle><p className="mt-1 text-[0.72rem] text-muted-foreground">Link the observation and evidence to client systems or components. Reference alignment remains subject to consultant review.</p></div><Badge variant={profile ? "info" : "outline"}>{profile ? `${relevant.length} relevant` : "No profile"}</Badge></div></CardHeader>
      <CardContent className="space-y-3 pt-4">
        {question.architectureTags?.length ? <div className="flex flex-wrap gap-1.5">{question.architectureTags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}</div> : null}
        {profile ? <div className="grid gap-2 md:grid-cols-2">{relevant.map((element) => <label key={element.id} className={`cursor-pointer rounded-lg border p-3 transition ${linked.has(element.id) ? "border-cyan-400 bg-cyan-50/70 dark:border-cyan-700 dark:bg-cyan-950/30" : "hover:border-cyan-300"}`}><div className="flex items-start gap-2"><input type="checkbox" checked={linked.has(element.id)} onChange={() => toggle(element.id)} className="mt-0.5 h-4 w-4 accent-cyan-700" /><div className="min-w-0"><p className="truncate text-xs font-semibold">{element.name}</p><p className="mt-0.5 text-[0.68rem] text-muted-foreground">{element.layer} · {element.lifecycleState} · {element.criticality}</p>{element.knownRisks ? <p className="mt-1 line-clamp-2 text-[0.68rem] leading-4 text-muted-foreground">{element.knownRisks}</p> : null}</div></div></label>)}</div> : <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">This assessment is not linked to a client architecture profile. Continue with the scorecard or add a profile from assessment setup.</p>}
        <div className="grid gap-2 sm:grid-cols-2"><div className="rounded-lg bg-muted/30 p-3"><p className="flex items-center gap-1.5 text-xs font-semibold"><Link2 className="h-3.5 w-3.5 text-cyan-700" />Linked elements</p><p className="mt-1 text-[0.72rem] text-muted-foreground">{linked.size ? [...linked].map((id) => profile?.elements.find((element) => element.id === id)?.name).filter(Boolean).join(", ") : "No system or component linked"}</p></div><div className="rounded-lg bg-muted/30 p-3"><p className="flex items-center gap-1.5 text-xs font-semibold"><ShieldCheck className="h-3.5 w-3.5 text-cyan-700" />Reference architecture</p><p className="mt-1 text-[0.72rem] text-muted-foreground">{reference ? `${reference.name}${reference.version ? ` · ${reference.version}` : ""}` : "No reference architecture selected"}</p></div></div>
      </CardContent>
    </Card>
  );
}
