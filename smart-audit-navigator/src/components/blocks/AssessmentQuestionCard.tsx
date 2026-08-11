import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  CircleSlash2,
  FileCheck2,
  Layers3,
  MessageCircleQuestion,
  MessageSquareText,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatPriorityLabel } from "@/lib/utils";
import type { Assessment, AssessmentCategory, AssessmentQuestion, RatingValue } from "@/types";
import { getRatingDisplay, ratingLabels } from "@/services/scoringService";
import ArchitectureContextPanel from "./ArchitectureContextPanel";
import { PriorityBadge } from "./shared";

const skipReasons = ["Not relevant", "Insufficient time", "Customer declined", "Information unavailable", "Covered elsewhere", "Other"];

const genericCriteria: Record<RatingValue, string> = {
  1: "The capability is mainly understood at awareness level, with limited repeatable practice or evidence.",
  2: "Basic practices exist, but visibility is inconsistent and processes are not standardized.",
  3: "A defined standard is used across the relevant scope, with ownership and repeatable evidence.",
  4: "The capability is measured, integrated, and actively improved using reliable operational evidence.",
  5: "The capability operates as a leading digital practice with adaptive insight, scalable governance, and demonstrated outcomes.",
};

const defaultPrompts = [
  "How is the current process performed?",
  "How is performance measured?",
  "What systems or data are used?",
  "What recurring issues are observed?",
];

export default function AssessmentQuestionCard({
  assessment,
  category,
  question,
  expanded,
  onExpandedChange,
  onChange,
  onPrevious,
  onNext,
  onSaveContinue,
  previousDisabled,
  nextDisabled,
}: {
  assessment: Assessment;
  category: AssessmentCategory;
  question: AssessmentQuestion;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onChange: (patch: Partial<AssessmentQuestion>) => void;
  onPrevious: () => void;
  onNext: () => void;
  onSaveContinue: () => void;
  previousDisabled: boolean;
  nextDisabled: boolean;
}) {
  const [newFollowUp, setNewFollowUp] = React.useState("");
  const title = question.title?.trim() || question.text.split(/[?.!]/)[0]?.trim() || "Assessment question";
  const criteria = question.score ? question.scoreCriteria?.[question.score as RatingValue] || genericCriteria[question.score as RatingValue] : "Select a rating to view the matching maturity criterion.";
  const preview = question.observation?.trim() || question.evidence?.trim() || question.notes?.trim();
  const followUps = question.followUpQuestions ?? question.followUps ?? [];

  const addFollowUp = () => {
    if (!newFollowUp.trim()) return;
    onChange({ followUpQuestions: [...followUps, newFollowUp.trim()], followUps: [...followUps, newFollowUp.trim()] });
    setNewFollowUp("");
  };

  const updateFollowUp = (index: number, value: string) => {
    const next = followUps.map((item, row) => row === index ? value : item);
    onChange({ followUpQuestions: next, followUps: next });
  };

  const deleteFollowUp = (index: number) => {
    const next = followUps.filter((_, row) => row !== index);
    onChange({ followUpQuestions: next, followUps: next });
  };

  return (
    <Card id={`question-${question.id}`} className="scroll-mt-24 overflow-hidden border-emerald-200/80 shadow-card dark:border-emerald-900/70">
      <CardHeader className="border-b bg-gradient-to-r from-emerald-50/90 via-card to-teal-50/75 pb-3 dark:from-emerald-950/35 dark:via-card dark:to-teal-950/25">
        <button type="button" onClick={() => onExpandedChange(!expanded)} className="flex w-full items-start justify-between gap-3 text-left" aria-expanded={expanded}>
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 min-w-12 shrink-0 items-center justify-center rounded-lg bg-emerald-700 px-2 font-mono text-xs font-bold text-white shadow-sm">{question.code ?? "—"}</span>
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><CardTitle className="text-base leading-6">{title}</CardTitle><PriorityBadge priority={category.priority} /></div><p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{question.text}</p><div className="mt-2 flex flex-wrap gap-1.5"><Badge variant="outline">{category.name}</Badge>{question.kind ? <Badge variant="secondary">{question.kind}</Badge> : null}{typeof question.score === "number" ? <Badge variant="success">{getRatingDisplay(question.score)}</Badge> : <Badge variant="outline">Not scored</Badge>}{question.skipped ? <Badge variant="warning"><CircleSlash2 className="mr-1 h-3 w-3" />Skipped</Badge> : null}{question.evidence?.trim() ? <Badge variant="success"><FileCheck2 className="mr-1 h-3 w-3" />Evidence</Badge> : null}{question.transcriptSegmentIds?.length ? <Badge variant="info"><MessageSquareText className="mr-1 h-3 w-3" />{question.transcriptSegmentIds.length} transcript</Badge> : null}</div></div>
          </div>
          <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-card">{expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>
        </button>
        {!expanded && preview ? <p className="ml-[60px] mt-2 line-clamp-2 rounded-lg bg-card/70 px-3 py-2 text-[0.72rem] leading-5 text-muted-foreground"><strong className="text-foreground">Current state:</strong> {preview}</p> : null}
      </CardHeader>

      {expanded ? <CardContent className="space-y-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/20 p-2.5">
          <Button size="sm" variant="ghost" disabled={previousDisabled} onClick={onPrevious}><ArrowLeft className="mr-1.5 h-3.5 w-3.5" />Previous</Button>
          <div className="text-center text-[0.72rem] text-muted-foreground"><span className="font-semibold text-foreground">{question.code}</span> · {formatPriorityLabel(category.priority)}</div>
          <div className="flex gap-2"><Button size="sm" variant="outline" onClick={onSaveContinue}><Save className="mr-1.5 h-3.5 w-3.5" />Save and Continue</Button><Button size="sm" disabled={nextDisabled} onClick={onNext}>Next<ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Button></div>
        </div>

        <section aria-labelledby={`rating-${question.id}`}>
          <div className="mb-2 flex items-center justify-between gap-3"><div><p id={`rating-${question.id}`} className="field-label mb-0">Maturity rating</p><p className="mt-1 text-[0.72rem] text-muted-foreground">Select the maturity state supported by the current evidence.</p></div>{question.skipped ? <Badge variant="warning">Excluded from scoring</Badge> : null}</div>
          <div className="grid gap-2 md:grid-cols-5">{([1, 2, 3, 4, 5] as RatingValue[]).map((value) => <button key={value} type="button" disabled={question.skipped} onClick={() => onChange({ score: value, skipped: false, skipReason: "" })} className={`rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${question.score === value ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm dark:bg-emerald-950/35 dark:text-emerald-100" : "bg-card hover:border-emerald-300 hover:bg-emerald-50/35 dark:hover:bg-emerald-950/20"}`}><span className="block text-base font-bold">{value}</span><span className="mt-1 block text-[0.7rem] font-semibold leading-4">{ratingLabels[value]}</span></button>)}</div>
        </section>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/65 p-4 dark:border-emerald-900/70 dark:bg-emerald-950/25"><div className="flex items-center gap-2"><Badge variant={question.score ? "success" : "outline"}>{question.score ? getRatingDisplay(question.score) : "Score criterion"}</Badge></div><p className="mt-2 text-sm leading-6">{criteria}</p></div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/55 p-4 dark:border-blue-900/60 dark:bg-blue-950/20"><div className="flex items-center gap-2"><MessageCircleQuestion className="h-4 w-4 text-blue-700 dark:text-blue-300" /><p className="text-xs font-semibold">Assessment questions</p></div><ul className="mt-2 grid gap-1.5 text-xs leading-5 text-muted-foreground sm:grid-cols-2">{(question.assessmentPrompts?.length ? question.assessmentPrompts : defaultPrompts).map((prompt) => <li key={prompt} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" /><span>{prompt}</span></li>)}</ul></div>

        <div><label className="field-label">Current State Observation</label><Textarea value={question.observation ?? ""} onChange={(event) => onChange({ observation: event.target.value })} className="min-h-[150px]" placeholder="Capture the customer's current process, systems, ownership, recurring issues, constraints, and observed outcomes…" /><p className="mt-1 text-[0.7rem] text-muted-foreground">Selected transcript text can be inserted from the persistent transcription panel below.</p></div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div><label className="field-label">Evidence</label><Textarea value={question.evidence ?? ""} onChange={(event) => onChange({ evidence: event.target.value })} className="min-h-[120px]" placeholder="Documents, screenshots, metrics, examples, interview evidence, or linked transcript snippets…" />{question.evidenceGuidance ? <p className="mt-1 rounded-md bg-muted/45 px-2.5 py-2 text-[0.7rem] leading-5 text-muted-foreground"><strong className="text-foreground">Evidence guidance:</strong> {question.evidenceGuidance}</p> : null}</div>
          <div><label className="field-label">Notes</label><Textarea value={question.notes ?? ""} onChange={(event) => onChange({ notes: event.target.value })} className="min-h-[120px]" placeholder="Unstructured consultant notes, context, and decisions…" /></div>
        </div>

        <div className="rounded-xl border bg-muted/20 p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold">Follow-up questions</p><p className="mt-1 text-[0.7rem] text-muted-foreground">Capture customer-specific follow-up without adding another scored question.</p></div><Badge variant="secondary">{followUps.length}</Badge></div><div className="mt-3 space-y-2">{followUps.map((followUp, index) => <div key={`${index}-${followUp}`} className="flex items-start gap-2"><span className="mt-2.5 font-mono text-[0.65rem] font-bold text-primary">F{index + 1}</span><Input value={followUp} onChange={(event) => updateFollowUp(index, event.target.value)} aria-label={`Follow-up question ${index + 1}`} /><Button size="icon" variant="ghost" className="shrink-0" onClick={() => deleteFollowUp(index)} aria-label="Delete follow-up question"><Trash2 className="h-3.5 w-3.5" /></Button></div>)}</div><div className="mt-3 flex gap-2"><Input value={newFollowUp} onChange={(event) => setNewFollowUp(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addFollowUp(); } }} placeholder="Add a follow-up question…" /><Button size="sm" variant="outline" onClick={addFollowUp}><Plus className="mr-1 h-3.5 w-3.5" />Add</Button></div></div>

        <div className="grid gap-3 sm:grid-cols-[190px_1fr]"><label className="flex cursor-pointer items-center gap-2 rounded-xl border bg-amber-50/55 p-3 text-xs font-semibold dark:bg-amber-950/20"><input type="checkbox" checked={Boolean(question.skipped)} onChange={(event) => onChange({ skipped: event.target.checked, score: event.target.checked ? undefined : question.score, skipReason: event.target.checked ? question.skipReason || "Not relevant" : "" })} className="h-4 w-4 accent-amber-700" />Skip question</label>{question.skipped ? <div><label className="field-label">Skip reason</label><Select value={question.skipReason || "Not relevant"} onChange={(event) => onChange({ skipReason: event.target.value })}>{skipReasons.map((reason) => <option key={reason}>{reason}</option>)}</Select></div> : <div className="flex items-center rounded-xl border bg-muted/20 px-3 text-xs text-muted-foreground">This question contributes to progress and category scoring after it is scored.</div>}</div>

        {question.architectureTags?.length ? <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/30 p-3"><Layers3 className="h-4 w-4 text-cyan-700" /><span className="text-xs font-semibold">Architecture layers:</span>{question.architectureTags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}</div> : null}
        <ArchitectureContextPanel assessment={assessment} question={question} onChange={onChange} />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4"><Button variant="outline" disabled={previousDisabled} onClick={onPrevious}><ArrowLeft className="mr-2 h-4 w-4" />Previous question</Button><div className="flex gap-2"><Button variant="outline" onClick={onSaveContinue}><Save className="mr-2 h-4 w-4" />Save and Continue</Button><Button disabled={nextDisabled} onClick={onNext}>Next question<ArrowRight className="ml-2 h-4 w-4" /></Button></div></div>
      </CardContent> : null}
    </Card>
  );
}
