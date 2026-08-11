import * as React from "react";
import { CheckCircle2, CircleDashed, ListPlus, Mic2, Plus, Save, Sparkles, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { navigate } from "@/lib/navigation";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { uid } from "@/lib/utils";
import type { Assessment, AssessmentCategory, AssessmentQuestion, DraftGap, TranscriptSegment } from "@/types";
import { getAssessment, saveAssessment } from "@/services/assessmentService";
import { ensureDraftFindings } from "@/services/recommendationService";
import { getAssessmentProgress, getCategoryScore, getMaturityLevel } from "@/services/scoringService";
import { normalizeQuestionDefinition } from "@/services/questionBankService";
import AssessmentAssistant from "./AssessmentAssistant";
import AssessmentQuestionNavigator from "./AssessmentQuestionNavigator";
import AssessmentQuestionCard from "./AssessmentQuestionCard";
import TranscriptionPanel from "./TranscriptionPanel";
import ArchitectureMapping from "./ArchitectureMapping";
import { NotFound, PageHeader, PriorityBadge, ProgressBar, StatusBadge } from "./shared";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const isReviewed = (question: AssessmentQuestion) => typeof question.score === "number" || Boolean(question.skipped && question.skipReason?.trim());
const questionTitle = (question: AssessmentQuestion) => question.title?.trim() || question.text.split(/[?.!]/)[0]?.trim() || "Assessment question";

function initialQuestionId(assessment?: Assessment) {
  if (!assessment) return "";
  const query = window.location.hash.split("?")[1];
  const requested = query ? new URLSearchParams(query).get("question") : null;
  const questions = assessment.categories.flatMap((category) => category.questions);
  return questions.find((question) => question.id === requested || question.code === requested)?.id ?? questions[0]?.id ?? "";
}

export default function AssessmentQuestionnaire({ id }: { id: string }) {
  const stored = getAssessment(id);
  const [assessment, setAssessment] = React.useState<Assessment | undefined>(stored ? clone(stored) : undefined);
  const [currentQuestionId, setCurrentQuestionId] = React.useState(() => initialQuestionId(stored));
  const [questionExpanded, setQuestionExpanded] = React.useState(true);
  const [transcriptOpen, setTranscriptOpen] = React.useState(false);
  const [assistantPrompt, setAssistantPrompt] = React.useState<string>();
  const [newQuestion, setNewQuestion] = React.useState("");
  const [message, setMessage] = React.useState("");

  if (!assessment) return <NotFound title="Assessment not found" />;

  const flat = assessment.categories.flatMap((category) => category.questions.map((question) => ({ category, question })));
  const currentIndex = Math.max(0, flat.findIndex((item) => item.question.id === currentQuestionId));
  const current = flat[currentIndex] ?? flat[0];
  const activeCategory = current?.category;
  const currentQuestion = current?.question;
  const reviewedCount = flat.filter((item) => isReviewed(item.question)).length;
  const progress = getAssessmentProgress(assessment);
  const categoryScore = activeCategory ? getCategoryScore(activeCategory) : null;
  const firstIncomplete = flat.find((item) => !isReviewed(item.question));
  const questionOptions = flat.map(({ category, question }) => ({ id: question.id, code: question.code ?? "—", title: questionTitle(question), category: category.name }));

  const update = (updater: (currentAssessment: Assessment) => Assessment) => {
    setAssessment((currentAssessment) => currentAssessment ? updater(currentAssessment) : currentAssessment);
    setMessage("");
  };

  const updateCategory = (categoryId: string, patch: Partial<AssessmentCategory>) => update((currentAssessment) => ({ ...currentAssessment, categories: currentAssessment.categories.map((category) => category.id === categoryId ? { ...category, ...patch } : category) }));
  const updateQuestion = (categoryId: string, questionId: string, patch: Partial<AssessmentQuestion>) => update((currentAssessment) => ({ ...currentAssessment, categories: currentAssessment.categories.map((category) => category.id !== categoryId ? category : { ...category, questions: category.questions.map((question) => question.id === questionId ? { ...question, ...patch } : question) }) }));

  const selectQuestion = (questionId: string) => {
    const target = flat.find((item) => item.question.id === questionId);
    setCurrentQuestionId(questionId);
    setQuestionExpanded(true);
    const code = target?.question.code ?? questionId;
    window.history.replaceState(null, "", `#/assessment/${assessment.id}?question=${encodeURIComponent(code)}`);
    requestAnimationFrame(() => document.getElementById(`question-${questionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const save = (continueMessage = "Assessment saved locally.") => {
    const saved = saveAssessment({ ...assessment, status: assessment.status === "Draft" ? "In Progress" : assessment.status });
    setAssessment(clone(saved));
    setMessage(continueMessage);
    return saved;
  };

  const goToIndex = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= flat.length) return;
    save("Current question saved.");
    selectQuestion(flat[nextIndex].question.id);
  };

  const complete = () => {
    const next = ensureDraftFindings({ ...assessment, status: "In Progress" });
    saveAssessment(next);
    navigate(`#/findings-review/${assessment.id}`);
  };

  const appendQuestionText = (field: "observation" | "notes" | "evidence", text: string) => {
    if (!currentQuestion || !activeCategory) return;
    updateQuestion(activeCategory.id, currentQuestion.id, { [field]: [currentQuestion[field], text].filter(Boolean).join("\n") });
  };

  const appendFollowUp = (text: string) => {
    if (!currentQuestion || !activeCategory) return;
    const next = [...(currentQuestion.followUpQuestions ?? currentQuestion.followUps ?? []), text];
    updateQuestion(activeCategory.id, currentQuestion.id, { followUpQuestions: next, followUps: next });
  };

  const addFindingDraft = (text: string) => {
    if (!currentQuestion || !activeCategory) return;
    const architectureElementId = currentQuestion.linkedArchitectureElementIds?.[0];
    const gap: DraftGap = {
      id: uid("gap"),
      title: `${currentQuestion.code ?? activeCategory.name} draft gap`,
      description: text,
      category: activeCategory.name,
      evidence: currentQuestion.evidence || currentQuestion.observation || "Consultant draft",
      severity: activeCategory.priority,
      confidence: 0.68,
      state: "Pending review",
      sourceQuestionId: currentQuestion.id,
      sourceQuestionCode: currentQuestion.code,
      sourceQuestionTitle: questionTitle(currentQuestion),
      sourceScore: currentQuestion.score,
      architectureLayer: currentQuestion.architectureTags?.[0],
      architectureElementId,
    };
    update((currentAssessment) => ({ ...currentAssessment, gaps: [...(currentAssessment.gaps ?? []), gap] }));
    setMessage("Draft finding added for review.");
  };

  const addQuestion = (kind: AssessmentQuestion["kind"]) => {
    if (!newQuestion.trim() || !activeCategory) return;
    const nextIndex = activeCategory.questions.length;
    const question = normalizeQuestionDefinition(
      { id: uid("question"), title: newQuestion.trim(), text: newQuestion.trim(), source: "custom", kind },
      activeCategory.name,
      nextIndex,
      { source: "custom" },
    );
    updateCategory(activeCategory.id, { questions: [...activeCategory.questions, question] });
    setNewQuestion("");
    requestAnimationFrame(() => selectQuestion(question.id));
  };

  const handleTranscript = (segments: TranscriptSegment[]) => {
    update((currentAssessment) => ({
      ...currentAssessment,
      transcriptSegmentIds: segments.map((segment) => segment.id),
      categories: currentAssessment.categories.map((category) => ({
        ...category,
        questions: category.questions.map((question) => ({ ...question, transcriptSegmentIds: segments.filter((segment) => segment.linkedQuestionId === question.id).map((segment) => segment.id) })),
      })),
    }));
  };

  if (!activeCategory || !currentQuestion) return <div className="page-shell"><NotFound title="No questions are configured for this assessment" /></div>;

  return (
    <div className="page-shell">
      <div id="assessment-details" className="scroll-mt-24"><PageHeader kicker="Assessment execution" title={`${assessment.clientName} · ${assessment.siteName}`} description={`${assessment.sector}${getEngagementSubSegment(assessment) ? ` · ${getEngagementSubSegment(assessment)}` : ""} · ${assessment.mode} · ${assessment.region}, ${assessment.country}`} back={{ label: "Engagements", route: "#/engagements" }} actions={<><Button variant="outline" onClick={() => save()}><Save className="mr-2 h-4 w-4" />Save draft</Button><Button onClick={complete}><CheckCircle2 className="mr-2 h-4 w-4" />Review findings</Button></>} /></div>

      <Card className="mb-4 overflow-hidden border-t-2 border-t-emerald-500"><CardContent className="grid gap-4 p-4 lg:grid-cols-[1fr_auto]"><div><div className="mb-2 flex flex-wrap items-center gap-2"><StatusBadge status={assessment.status} /><Badge variant="secondary">{assessment.consultantName}</Badge><Badge variant="outline">Assessment {reviewedCount} / {flat.length}</Badge><Badge variant="outline">{assessment.transcriptSegmentIds.length} transcript segments</Badge></div><ProgressBar value={progress} label={`${reviewedCount} of ${flat.length} questions reviewed`} /></div><div className="flex flex-wrap items-center gap-2 self-end"><Button size="sm" variant="outline" disabled={!firstIncomplete} onClick={() => firstIncomplete && selectQuestion(firstIncomplete.question.id)}><Target className="mr-1.5 h-3.5 w-3.5" />Jump to first incomplete</Button>{message ? <span className="text-xs text-emerald-700 dark:text-emerald-300">{message}</span> : null}</div></CardContent></Card>

      <div className="flex min-w-0 items-start gap-4">
        <AssessmentQuestionNavigator assessment={assessment} activeQuestionId={currentQuestion.id} onSelectQuestion={(questionId) => selectQuestion(questionId)} />

        <main className="min-w-0 flex-1 space-y-4">
          <Card className="border-l-2 border-l-emerald-500"><CardContent className="grid gap-4 p-4 lg:grid-cols-[1fr_auto]"><div><div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{activeCategory.name}</Badge><PriorityBadge priority={activeCategory.priority} /><Badge variant="secondary">{activeCategory.questions.filter((question) => isReviewed(question)).length}/{activeCategory.questions.length} reviewed</Badge></div><label className="field-label mt-3">Category notes</label><Textarea value={activeCategory.notes ?? ""} onChange={(event) => updateCategory(activeCategory.id, { notes: event.target.value })} className="min-h-[72px]" placeholder="Cross-question context and category-level observations…" /></div><div className="self-start rounded-xl bg-muted/40 px-4 py-3 text-right"><p className="text-[0.68rem] uppercase tracking-wide text-muted-foreground">Category average</p><p className="mt-1 text-xl font-semibold">{categoryScore?.toFixed(1) ?? "—"}<span className="text-xs font-normal text-muted-foreground"> / 5</span></p><p className="text-[0.7rem] text-muted-foreground">{categoryScore ? getMaturityLevel(categoryScore) : "Not yet scored"}</p></div></CardContent></Card>

          <AssessmentQuestionCard assessment={assessment} category={activeCategory} question={currentQuestion} expanded={questionExpanded} onExpandedChange={setQuestionExpanded} onChange={(patch) => updateQuestion(activeCategory.id, currentQuestion.id, patch)} onPrevious={() => goToIndex(currentIndex - 1)} onNext={() => goToIndex(currentIndex + 1)} onSaveContinue={() => currentIndex < flat.length - 1 ? goToIndex(currentIndex + 1) : save()} previousDisabled={currentIndex === 0} nextDisabled={currentIndex === flat.length - 1} />

          <Card><CardHeader className="pb-3"><CardTitle>Add a question during the assessment</CardTitle></CardHeader><CardContent><div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"><Input value={newQuestion} onChange={(event) => setNewQuestion(event.target.value)} placeholder="Customer-specific question title and text…" /><Button variant="outline" onClick={() => addQuestion("optional")}><ListPlus className="mr-1.5 h-3.5 w-3.5" />Custom</Button><Button variant="outline" onClick={() => addQuestion("follow-up")}><Plus className="mr-1.5 h-3.5 w-3.5" />Follow-up</Button></div></CardContent></Card>

          <Card id="meeting-transcript" className="scroll-mt-24 overflow-hidden"><CardHeader className="pb-3"><button type="button" onClick={() => setTranscriptOpen(!transcriptOpen)} className="flex w-full items-center justify-between text-left"><div><CardTitle className="flex items-center gap-2"><Mic2 className="h-4 w-4 text-primary" />Persistent meeting transcript</CardTitle><p className="mt-1 text-xs text-muted-foreground">Transcription stays active while the question navigator changes. New segments inherit the active question.</p></div><Badge variant="secondary">{transcriptOpen ? "Hide panel" : "Open panel"}</Badge></button></CardHeader><div className={transcriptOpen ? "" : "hidden"}><CardContent><TranscriptionPanel engagementId={assessment.id} linkedQuestionId={currentQuestion.id} questionOptions={questionOptions} onAddObservation={(text) => appendQuestionText("observation", text)} onAddToNotes={(text) => appendQuestionText("notes", text)} onAddEvidence={(text) => appendQuestionText("evidence", text)} onAddFollowUp={appendFollowUp} onAskAssistant={(text) => setAssistantPrompt(`Summarize transcript for ${currentQuestion.code}: ${text}`)} onTranscriptChange={handleTranscript} /></CardContent></div></Card>

          <div className="grid gap-4 xl:grid-cols-2">
            <div id="assessment-assistant" className="scroll-mt-24"><AssessmentAssistant assessment={assessment} category={activeCategory} question={currentQuestion} initialPrompt={assistantPrompt} onAddNotes={(text) => appendQuestionText("notes", text)} onAddFollowUp={appendFollowUp} onAddEvidence={(text) => appendQuestionText("evidence", text)} onAddFindingDraft={addFindingDraft} /></div>
            <Card className="border-violet-200/80 dark:border-violet-900/70"><CardHeader className="bg-violet-50/55 pb-3 dark:bg-violet-950/20"><CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-700 dark:text-violet-300" />Active question context</CardTitle></CardHeader><CardContent className="space-y-3 pt-4 text-xs"><div className="rounded-lg bg-muted/35 p-3"><p className="font-semibold">{currentQuestion.code} · {questionTitle(currentQuestion)}</p><p className="mt-1 leading-5 text-muted-foreground">{currentQuestion.text}</p></div><div className="grid grid-cols-2 gap-2"><div className="rounded-lg border p-3"><p className="text-muted-foreground">Progress</p><p className="mt-1 font-semibold">{reviewedCount} / {flat.length}</p></div><div className="rounded-lg border p-3"><p className="text-muted-foreground">Source links</p><p className="mt-1 font-semibold">{(currentQuestion.transcriptSegmentIds?.length ?? 0) + (currentQuestion.linkedArchitectureElementIds?.length ?? 0)}</p></div></div><Button className="w-full" onClick={complete}>Proceed to Findings Review</Button></CardContent></Card>
          </div>

          {assessment.architectureProfileId ? <ArchitectureMapping assessment={assessment} onMappingIdsChange={(architectureMappingIds) => update((currentAssessment) => ({ ...currentAssessment, architectureMappingIds }))} /> : null}
        </main>
      </div>
    </div>
  );
}
