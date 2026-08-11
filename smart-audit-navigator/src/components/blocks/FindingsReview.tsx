import * as React from "react";
import { Check, CheckCheck, FileCheck2, Lightbulb, Route, Save, ShieldQuestion, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { navigate } from "@/lib/navigation";
import { priorityOptions } from "@/lib/utils";
import type { Assessment, DraftGap, DraftRecommendation, ReviewState, RoadmapCandidate } from "@/types";
import { getAssessment, saveAssessment } from "@/services/assessmentService";
import { ensureDraftFindings } from "@/services/recommendationService";
import { getCategoryScore, getMaturityLevel } from "@/services/scoringService";
import { getTranscriptSegments } from "@/services/transcriptionService";
import { getArchitectureMappingsForAssessment, saveArchitectureMapping } from "@/services/architectureMappingService";
import { getArchitectureProfile } from "@/services/architectureService";
import ArchitectureMapping from "./ArchitectureMapping";
import { NotFound, PageHeader, PriorityBadge, ReviewBadge } from "./shared";

export default function FindingsReview({ id }: { id: string }) {
  const stored = getAssessment(id);
  const initial = stored ? ensureDraftFindings(stored) : undefined;
  const [assessment, setAssessment] = React.useState<Assessment | undefined>(initial ? JSON.parse(JSON.stringify(initial)) : undefined);
  const [message, setMessage] = React.useState("");
  const [confirmPending, setConfirmPending] = React.useState(false);
  const [, setArchitectureRevision] = React.useState(0);
  const transcript = assessment ? getTranscriptSegments(assessment.id) : [];
  const architectureMappings = assessment ? getArchitectureMappingsForAssessment(assessment.id) : [];
  const architectureProfile = assessment ? getArchitectureProfile(assessment.architectureProfileId) : undefined;

  React.useEffect(() => {
    if (initial && !stored?.gaps?.length && !stored?.recommendations?.length && !stored?.roadmapCandidates?.length) saveAssessment(initial);
  }, []);

  if (!assessment) return <NotFound title="Findings review not found" />;

  const update = (patch: Partial<Assessment>) => { setAssessment({ ...assessment, ...patch }); setMessage(""); };
  const save = (next = assessment) => { const saved = saveAssessment(next); setAssessment(saved); setMessage("Review decisions saved locally."); };

  const updateGap = (id: string, patch: Partial<DraftGap>) => update({ gaps: (assessment.gaps ?? []).map((item) => item.id === id ? { ...item, ...patch } : item) });
  const updateRecommendation = (id: string, patch: Partial<DraftRecommendation>) => update({ recommendations: (assessment.recommendations ?? []).map((item) => item.id === id ? { ...item, ...patch } : item) });
  const updateRoadmap = (id: string, patch: Partial<RoadmapCandidate>) => update({ roadmapCandidates: (assessment.roadmapCandidates ?? []).map((item) => item.id === id ? { ...item, ...patch } : item) });

  const allItems = [...(assessment.gaps ?? []), ...(assessment.recommendations ?? []), ...(assessment.roadmapCandidates ?? [])];
  const pending = allItems.filter((item) => item.state === "Pending review").length + architectureMappings.filter((item) => item.reviewState === "Pending review").length;
  const accepted = allItems.filter((item) => item.state === "Accepted" || item.state === "Edited").length + architectureMappings.filter((item) => item.reviewState === "Accepted" || item.reviewState === "Edited").length;
  const rejected = allItems.filter((item) => item.state === "Rejected").length + architectureMappings.filter((item) => item.reviewState === "Rejected").length;

  const acceptAll = () => {
    update({
      gaps: (assessment.gaps ?? []).map((item) => ({ ...item, state: "Accepted" as const })),
      recommendations: (assessment.recommendations ?? []).map((item) => ({ ...item, state: "Accepted" as const })),
      roadmapCandidates: (assessment.roadmapCandidates ?? []).map((item) => ({ ...item, state: "Accepted" as const })),
    });
    architectureMappings.forEach((mapping) => saveArchitectureMapping({ ...mapping, reviewState: "Accepted" }));
    setArchitectureRevision((value) => value + 1);
  };
  const rejectLowConfidence = () => update({
    gaps: (assessment.gaps ?? []).map((item) => item.confidence < 0.7 ? { ...item, state: "Rejected" as const } : item),
    recommendations: (assessment.recommendations ?? []).map((item) => item.confidence < 0.7 ? { ...item, state: "Rejected" as const } : item),
    roadmapCandidates: (assessment.roadmapCandidates ?? []).map((item) => item.confidence < 0.7 ? { ...item, state: "Rejected" as const } : item),
  });

  const finalize = (excludePending = false) => {
    if (pending && !excludePending) { setConfirmPending(true); setMessage("Pending drafts must be reviewed or explicitly excluded before final results are generated."); return; }
    const next: Assessment = {
      ...assessment,
      gaps: (assessment.gaps ?? []).map((item) => item.state === "Pending review" ? { ...item, state: "Rejected" } : item),
      recommendations: (assessment.recommendations ?? []).map((item) => item.state === "Pending review" ? { ...item, state: "Rejected" } : item),
      roadmapCandidates: (assessment.roadmapCandidates ?? []).map((item) => item.state === "Pending review" ? { ...item, state: "Rejected" } : item),
      findingsReviewComplete: true,
      status: "Report Ready",
      reportStatus: assessment.reportStatus === "Not Started" ? "Draft" : assessment.reportStatus,
    };
    architectureMappings.forEach((mapping) => {
      if (mapping.reviewState === "Pending review") saveArchitectureMapping({ ...mapping, reviewState: "Rejected" });
    });
    saveAssessment(next);
    navigate(`#/results/${assessment.id}`);
  };

  return (
    <div className="page-shell">
      <PageHeader kicker="Review gate" title="Findings Review" description={`${assessment.clientName} · ${assessment.siteName}. Modify, accept, reject, or refine draft findings before Results, Roadmap, Gantt, and Report outputs are generated.`} back={{ label: "Back to questionnaire", route: `#/assessment/${assessment.id}` }} actions={<><Button variant="outline" onClick={() => save()}><Save className="mr-2 h-4 w-4" />Save review</Button><Button onClick={() => finalize()}><CheckCheck className="mr-2 h-4 w-4" />Continue to Results</Button></>} />

      <Card className="mb-4"><CardContent className="grid gap-3 p-4 sm:grid-cols-3"><div className="rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950/35"><p className="text-xs text-emerald-700 dark:text-emerald-300">Accepted / edited</p><p className="mt-1 text-xl font-semibold">{accepted}</p></div><div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-950/35"><p className="text-xs text-amber-700 dark:text-amber-300">Pending review</p><p className="mt-1 text-xl font-semibold">{pending}</p></div><div className="rounded-lg bg-red-50 p-3 dark:bg-red-950/35"><p className="text-xs text-red-700 dark:text-red-300">Rejected</p><p className="mt-1 text-xl font-semibold">{rejected}</p></div></CardContent></Card>

      <div className="mb-4 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={acceptAll}><Check className="mr-1.5 h-3.5 w-3.5" />Accept all</Button><Button size="sm" variant="outline" onClick={rejectLowConfidence}><ShieldQuestion className="mr-1.5 h-3.5 w-3.5" />Reject all low-confidence drafts</Button>{message ? <span className="self-center text-xs text-muted-foreground">{message}</span> : null}</div>

      <section id="score-review" className="scroll-mt-24 space-y-3">
        <div><p className="section-kicker">A · Category score review</p><h2 className="section-heading mt-1">Category scores, evidence, and transcript context</h2></div>
        <div className="grid gap-3 lg:grid-cols-2">
          {assessment.categories.map((category) => {
            const score = getCategoryScore(category);
            const evidence = category.reviewEvidenceSummary ?? category.questions.map((question) => question.evidence).filter(Boolean).join(" ");
            const transcriptCount = transcript.filter((segment) => category.questions.some((question) => segment.linkedQuestionId === question.id || question.transcriptSegmentIds?.includes(segment.id))).length;
            return <Card key={category.id}><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold">{category.name}</h3><PriorityBadge priority={category.priority} /></div><p className="mt-1 text-xs text-muted-foreground">{score ? `${score.toFixed(1)} · ${getMaturityLevel(score)}` : "Not scored"}</p></div><Badge variant="outline">{transcriptCount} transcript refs</Badge></div><div className="mt-3 grid gap-3 sm:grid-cols-[160px_1fr]"><div><label className="field-label">Score adjustment</label><Select value={category.reviewScoreOverride ?? ""} onChange={(event) => update({ categories: assessment.categories.map((item) => item.id === category.id ? { ...item, reviewScoreOverride: event.target.value ? Number(event.target.value) : undefined } : item) })}><option value="">Use calculated</option>{[1,2,3,4,5].map((value) => <option key={value} value={value}>{value}</option>)}</Select></div><div><label className="field-label">Evidence summary</label><Textarea value={evidence} onChange={(event) => update({ categories: assessment.categories.map((item) => item.id === category.id ? { ...item, reviewEvidenceSummary: event.target.value } : item) })} className="min-h-[74px]" /></div></div><div className="mt-3"><label className="field-label">Category notes</label><Textarea value={category.notes ?? ""} onChange={(event) => update({ categories: assessment.categories.map((item) => item.id === category.id ? { ...item, notes: event.target.value } : item) })} className="min-h-[64px]" /></div></CardContent></Card>;
          })}
        </div>
      </section>

      <ReviewSection id="draft-gaps" title="B · Draft gaps" icon={<FileCheck2 className="h-4 w-4" />}>
        {(assessment.gaps ?? []).map((gap) => <ReviewCard key={gap.id} state={gap.state} confidence={gap.confidence} onState={(state) => updateGap(gap.id, { state })}><div className="grid gap-3 sm:grid-cols-[1fr_160px]"><div><label className="field-label">Title</label><Input value={gap.title} onChange={(event) => updateGap(gap.id, { title: event.target.value, state: "Edited" })} /></div><div><label className="field-label">Severity</label><Select value={gap.severity} onChange={(event) => updateGap(gap.id, { severity: event.target.value as DraftGap["severity"], state: "Edited" })}>{priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select></div></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><div><label className="field-label">Description</label><Textarea value={gap.description} onChange={(event) => updateGap(gap.id, { description: event.target.value, state: "Edited" })} /></div><div><label className="field-label">Evidence</label><Textarea value={gap.evidence} onChange={(event) => updateGap(gap.id, { evidence: event.target.value, state: "Edited" })} /></div></div><div className="mt-2 flex flex-wrap gap-2"><Badge variant="secondary">{gap.category}</Badge>{gap.sourceQuestionCode ? <Badge variant="outline">Question {gap.sourceQuestionCode}</Badge> : null}{gap.sourceQuestionTitle ? <Badge variant="outline">{gap.sourceQuestionTitle}</Badge> : null}{typeof gap.sourceScore === "number" ? <Badge variant="outline">Score {gap.sourceScore} / 5</Badge> : null}{gap.architectureLayer ? <Badge variant="outline">{gap.architectureLayer}</Badge> : null}{gap.architectureElementName ? <Badge variant="outline">{gap.architectureElementName}</Badge> : null}{gap.transcriptSource ? <Badge variant="outline">{gap.transcriptSource}</Badge> : null}</div></ReviewCard>)}
      </ReviewSection>

      {assessment.architectureProfileId ? <ReviewSection id="architecture-gaps" title="C · Architecture mappings and gaps" icon={<ShieldQuestion className="h-4 w-4" />}>
        <div className="rounded-xl border border-cyan-200 bg-cyan-50/45 p-3 text-xs text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/20 dark:text-cyan-100">Review current-state mappings for {architectureProfile?.name ?? "the selected client architecture profile"}. Only Accepted or Edited architecture gaps continue to Results, Roadmap, Gantt, and Report.</div>
        <ArchitectureMapping assessment={assessment} reviewMode onChange={() => setArchitectureRevision((value) => value + 1)} />
      </ReviewSection> : null}

      <ReviewSection id="draft-recommendations" title={`${assessment.architectureProfileId ? "D" : "C"} · Draft recommendations`} icon={<Lightbulb className="h-4 w-4" />}>
        {(assessment.recommendations ?? []).map((recommendation) => <ReviewCard key={recommendation.id} state={recommendation.state} confidence={recommendation.confidence} onState={(state) => updateRecommendation(recommendation.id, { state })}><div><label className="field-label">Recommendation</label><Textarea value={recommendation.text} onChange={(event) => updateRecommendation(recommendation.id, { text: event.target.value, state: "Edited" })} /></div><div className="mt-3 grid gap-3 sm:grid-cols-[1fr_160px]"><div><label className="field-label">Rationale</label><Textarea value={recommendation.rationale} onChange={(event) => updateRecommendation(recommendation.id, { rationale: event.target.value, state: "Edited" })} className="min-h-[72px]" /></div><div><label className="field-label">Priority</label><Select value={recommendation.priority} onChange={(event) => updateRecommendation(recommendation.id, { priority: event.target.value as DraftRecommendation["priority"], state: "Edited" })}>{priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select><Badge variant="secondary" className="mt-3">{recommendation.category}</Badge></div></div></ReviewCard>)}
      </ReviewSection>

      <ReviewSection id="roadmap-candidates" title={`${assessment.architectureProfileId ? "E" : "D"} · Draft roadmap candidates`} icon={<Route className="h-4 w-4" />}>
        {(assessment.roadmapCandidates ?? []).map((item) => <ReviewCard key={item.id} state={item.state} confidence={item.confidence} onState={(state) => updateRoadmap(item.id, { state })}><div className="grid gap-3 sm:grid-cols-[1fr_150px_150px]"><div><label className="field-label">Initiative</label><Input value={item.initiative} onChange={(event) => updateRoadmap(item.id, { initiative: event.target.value, state: "Edited" })} /></div><div><label className="field-label">Time horizon</label><Select value={item.horizon} onChange={(event) => updateRoadmap(item.id, { horizon: event.target.value as RoadmapCandidate["horizon"], state: "Edited" })}><option>30 Days</option><option>90 Days</option><option>180 Days</option><option>365 Days</option></Select></div><div><label className="field-label">Priority</label><Select value={item.priority} onChange={(event) => updateRoadmap(item.id, { priority: event.target.value as RoadmapCandidate["priority"], state: "Edited" })}>{priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select></div></div><div className="mt-2 flex flex-wrap gap-2"><Badge variant="secondary">{item.category}</Badge><Badge variant="outline">{item.status}</Badge>{item.evidenceSource ? <Badge variant="outline">{item.evidenceSource}</Badge> : null}</div></ReviewCard>)}
      </ReviewSection>

      <Card id="review-summary" className="scroll-mt-24 mt-5"><CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"><div><p className="font-semibold">Finalize reviewed findings</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Only Accepted and Edited items will appear in Results, Roadmap, Gantt, and Report.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => save()}><Save className="mr-2 h-4 w-4" />Save review</Button><Button onClick={() => finalize()}><Sparkles className="mr-2 h-4 w-4" />Generate Results</Button>{confirmPending && pending ? <Button variant="destructive" onClick={() => finalize(true)}>Continue and exclude {pending} pending</Button> : null}</div></CardContent></Card>
    </div>
  );
}

function ReviewSection({ id, title, icon, children }: { id?: string; title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-24 mt-7 space-y-3"><div><p className="section-kicker flex items-center gap-2">{icon}{title}</p></div><div className="space-y-3">{children}</div></section>;
}

function ReviewCard({ state, confidence, onState, children }: { state: ReviewState; confidence: number; onState: (state: ReviewState) => void; children: React.ReactNode }) {
  return <Card className={state === "Accepted" || state === "Edited" ? "border-emerald-300 dark:border-emerald-900" : state === "Rejected" ? "border-red-300 opacity-75 dark:border-red-900" : ""}><CardContent className="p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><ReviewBadge state={state} /><Badge variant="outline">{Math.round(confidence * 100)}% confidence</Badge></div><div className="flex gap-2"><Button size="sm" variant={state === "Accepted" ? "default" : "outline"} onClick={() => onState("Accepted")}><Check className="mr-1 h-3.5 w-3.5" />Accept</Button><Button size="sm" variant={state === "Rejected" ? "destructive" : "outline"} onClick={() => onState("Rejected")}><X className="mr-1 h-3.5 w-3.5" />Reject</Button></div></div>{children}</CardContent></Card>;
}
