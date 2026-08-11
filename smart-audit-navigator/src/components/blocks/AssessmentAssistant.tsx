import * as React from "react";
import { Bot, ClipboardPlus, FileCheck2, Lightbulb, MessageCircleQuestion, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { Assessment, AssessmentCategory, AssessmentQuestion } from "@/types";
import { formatPriorityLabel } from "@/lib/utils";
import { getCategoryScore, getMaturityLevel, getRatingDisplay } from "@/services/scoringService";
import { getTranscriptSegments } from "@/services/transcriptionService";
import { getArchitectureProfile, getReferenceArchitecture } from "@/services/architectureService";

const prompts = [
  "Explain this category",
  "Suggest follow-up questions",
  "Draft a gap statement",
  "Improve my notes",
  "What evidence should I ask for?",
  "Summarize transcript for this question",
  "Identify possible gaps from transcript",
  "Draft a recommendation",
  "Why is this score low?",
];

const categoryContext: Record<string, string> = {
  "Operational Excellence": "how operating routines, performance management, standard work, and improvement action work together",
  Quality: "how quality risk, traceability, prevention, root cause, and learning are managed",
  "Asset Management": "how asset risk, condition, reliability, and work execution inform decisions",
  "Change Management": "how adoption, roles, behavior, sponsorship, and benefit realization are managed",
  "Data Management": "how data ownership, definitions, quality, access, and integration support trusted decisions",
  "AI Technologies": "how AI use cases, data readiness, risk, skills, workflow adoption, and value are governed",
  Cybersecurity: "how governance, asset visibility, identity and access, incident response, recovery, third-party risk, and operational technology security are managed",
  "WEF Assessment": "how transformation connects to resilience, sustainability, workforce outcomes, and industry intelligence",
};

function createResponse(prompt: string, assessment: Assessment, category: AssessmentCategory, question?: AssessmentQuestion) {
  const score = question?.score;
  const categoryScore = getCategoryScore(category);
  const transcript = getTranscriptSegments(assessment.id)
    .filter((segment) => !question || segment.linkedQuestionId === question.id || question.transcriptSegmentIds?.includes(segment.id))
    .map((segment) => segment.text);
  const lower = prompt.toLowerCase();
  const context = categoryContext[category.name];
  const profile = getArchitectureProfile(assessment.architectureProfileId);
  const reference = getReferenceArchitecture(assessment.referenceArchitectureId);
  const linkedElements = profile?.elements.filter((element) => question?.linkedArchitectureElementIds?.includes(element.id)) ?? [];
  const architectureContext = linkedElements.length
    ? ` Linked architecture: ${linkedElements.map((element) => `${element.name} (${element.layer}, ${element.lifecycleState}, ${element.criticality})`).join("; ")}.`
    : profile
      ? ` Client architecture profile: ${profile.name}.`
      : "";

  if (lower.includes("explain")) return `${category.name} reviews ${context}. The configured priority for this engagement is ${formatPriorityLabel(category.priority)}, so evidence should focus on repeatability, ownership, outcomes, and the next practical improvement.`;
  if (lower.includes("follow-up")) return `What recent example demonstrates the current practice? Who owns the decision or process? Which measure shows it is working? What prevents consistent use across teams? What would improve the maturity level by one step?`;
  if (lower.includes("evidence")) return `Ask for a recent operating example, named owner, process or governance record, performance measure, exception or failure example, and evidence that actions are closed and benefits reviewed.`;
  if (lower.includes("transcript")) return transcript.length ? `Transcript context: ${transcript.join(" ")}` : "No transcript segment is currently linked to this question. Select a transcript segment and add it as evidence, notes, or follow-up support.";
  if (lower.includes("gap")) return `${category.name} gap: the current practice is ${score ? getRatingDisplay(score).toLowerCase() : "not yet fully evidenced"}, and the available evidence suggests that ownership, consistency, or closed-loop improvement is not yet sufficient to make the capability repeatable across the operating context.`;
  if (lower.includes("recommendation")) return `Prioritize a focused ${category.name.toLowerCase()} improvement cycle: confirm the highest-value workflow, name an accountable owner, define a small evidence set and outcome measure, pilot the change, and review adoption before scaling.`;
  if (lower.includes("why") && lower.includes("low")) return `A score is considered low when evidence shows awareness or basic practice but limited standardization, ownership, measurement, or repeatability. Current question rating: ${getRatingDisplay(score)}; category average: ${categoryScore?.toFixed(1) ?? "not available"} (${categoryScore ? getMaturityLevel(categoryScore) : "unrated"}).`;
  if (lower.includes("improve my notes")) return question?.notes ? `Refined note: ${question.notes.trim()} This should be linked to a named owner, recent example, and measurable next action before finalizing the finding.` : "Capture the current practice, a specific example, the consequence of the gap, the accountable owner, and the next evidence or action required.";
  return `${assessment.clientName} · ${assessment.siteName}: ${category.name} is currently ${categoryScore ? `${categoryScore.toFixed(1)} (${getMaturityLevel(categoryScore)})` : "not fully scored"}. Use the question evidence, current-state observation, consultant notes, local transcript context, and approved architecture context to draft a precise, reviewable finding.${architectureContext}${reference ? ` Selected reference: ${reference.name}.` : ""}`;
}

export default function AssessmentAssistant({
  assessment,
  category,
  question,
  onAddNotes,
  onAddFollowUp,
  onAddEvidence,
  onAddFindingDraft,
  initialPrompt,
}: {
  assessment: Assessment;
  category: AssessmentCategory;
  question?: AssessmentQuestion;
  onAddNotes: (text: string) => void;
  onAddFollowUp: (text: string) => void;
  onAddEvidence: (text: string) => void;
  onAddFindingDraft: (text: string) => void;
  initialPrompt?: string;
}) {
  const [prompt, setPrompt] = React.useState(initialPrompt ?? "Explain this category");
  const [answer, setAnswer] = React.useState(() => createResponse(initialPrompt ?? "Explain this category", assessment, category, question));

  React.useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
      setAnswer(createResponse(initialPrompt, assessment, category, question));
    }
  }, [initialPrompt, assessment, category, question]);

  const run = (value = prompt) => {
    setPrompt(value);
    setAnswer(createResponse(value, assessment, category, question));
  };

  return (
    <Card>
      <CardHeader className="pb-3"><div className="flex items-center justify-between gap-3"><CardTitle className="flex items-center gap-2"><Bot className="h-4 w-4 text-primary" />Assessment Assistant</CardTitle><Badge variant="secondary"><Sparkles className="mr-1 h-3 w-3" />Local</Badge></div></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">{prompts.map((item) => <button key={item} type="button" onClick={() => run(item)} className="rounded-full border px-3 py-1.5 text-[0.72rem] font-medium transition hover:border-primary/35 hover:bg-accent">{item}</button>)}</div>
        <Textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} className="min-h-[62px]" />
        <Button size="sm" onClick={() => run()}><Sparkles className="mr-1.5 h-3.5 w-3.5" />Generate local draft</Button>
        <Textarea value={answer} onChange={(event) => setAnswer(event.target.value)} className="min-h-[130px]" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => onAddNotes(answer)}><ClipboardPlus className="mr-1 h-3.5 w-3.5" />Add to notes</Button>
          <Button size="sm" variant="outline" onClick={() => onAddFollowUp(answer)}><MessageCircleQuestion className="mr-1 h-3.5 w-3.5" />Follow-up</Button>
          <Button size="sm" variant="outline" onClick={() => onAddEvidence(answer)}><FileCheck2 className="mr-1 h-3.5 w-3.5" />Evidence</Button>
          <Button size="sm" variant="outline" onClick={() => onAddFindingDraft(answer)}><Lightbulb className="mr-1 h-3.5 w-3.5" />Finding draft</Button>
        </div>
      </CardContent>
    </Card>
  );
}
