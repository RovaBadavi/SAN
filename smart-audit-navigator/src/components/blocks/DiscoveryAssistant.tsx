import * as React from "react";
import { Bot, ClipboardPlus, FileText, Lightbulb, ListTodo, MessageCircleQuestion, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { DiscoveryWorkshopRecord } from "@/types";
import { formatPriorityLabel } from "@/lib/utils";
import { getTranscriptSegments } from "@/services/transcriptionService";

const prompts = [
  "Summarize workshop notes",
  "Identify likely improvement areas",
  "Draft follow-up questions",
  "Organize customer priorities",
  "Turn notes into current-state summary",
  "Prepare short report summary",
  "Extract themes from transcript",
];

function responseFor(prompt: string, workshop: DiscoveryWorkshopRecord) {
  const transcript = getTranscriptSegments(workshop.id).map((item) => item.text);
  const agendaNotes = workshop.agenda.filter((item) => item.notes).map((item) => `${item.title}: ${item.notes}`);
  const themes = [...workshop.brainstorming.map((item) => item.text), ...transcript].filter(Boolean);
  const lower = prompt.toLowerCase();
  if (lower.includes("improvement")) {
    return workshop.improvementAreas.length
      ? workshop.improvementAreas.map((item) => `${item.title}: ${item.description}`).join(" ")
      : `Potential improvement area: create a focused action around ${themes[0] ?? "the highest-priority operating pain point"}, with a named owner and a clear business outcome.`;
  }
  if (lower.includes("follow-up")) {
    return workshop.followUpQuestions.length
      ? workshop.followUpQuestions.join(" ")
      : "Which current workflow creates the greatest decision delay? What evidence would demonstrate meaningful improvement in the next 90 days? Who should own the first pilot?";
  }
  if (lower.includes("priorit")) {
    return workshop.priorities.length
      ? [...workshop.priorities].sort((a, b) => (a.importance === "High" ? -1 : b.importance === "High" ? 1 : 0)).map((item) => `${formatPriorityLabel(item.importance)}: ${item.title} — ${item.description}`).join(" ")
      : "No customer priorities are recorded yet. Start with business impact, urgency, and relationship to the discussed agenda topic.";
  }
  if (lower.includes("current-state")) {
    return Object.entries(workshop.currentState).filter(([, value]) => value).map(([key, value]) => `${key.replace(/([A-Z])/g, " $1")}: ${value}`).join(" ") || "Current-state notes are not yet available.";
  }
  if (lower.includes("report")) {
    const priorities = workshop.priorities.slice(0, 3).map((item) => item.title).join(", ");
    const gaps = workshop.improvementAreas.slice(0, 3).map((item) => item.title).join(", ");
    return `The discovery workshop focused on ${agendaNotes.slice(0, 3).map((item) => item.split(":")[0]).join(", ") || "business and operating priorities"}. Customer priorities include ${priorities || "items still being confirmed"}. The main improvement areas are ${gaps || "still being refined"}. Next steps should remain exploratory and owner-led.`;
  }
  if (lower.includes("transcript")) {
    return transcript.length ? `Transcript themes: ${transcript.slice(0, 5).join(" ")}` : "No saved transcript segments are available for this workshop.";
  }
  return agendaNotes.length ? `Workshop summary: ${agendaNotes.slice(0, 6).join(" ")} ${themes.slice(0, 3).join(" ")}` : "Add agenda notes, brainstorming items, priorities, or transcript segments to generate a richer local summary.";
}

export default function DiscoveryAssistant({
  workshop,
  onAddBrainstorm,
  onAddImprovement,
  onAddFollowUp,
  onAddReportSummary,
  initialPrompt,
}: {
  workshop: DiscoveryWorkshopRecord;
  onAddBrainstorm: (text: string) => void;
  onAddImprovement: (text: string) => void;
  onAddFollowUp: (text: string) => void;
  onAddReportSummary: (text: string) => void;
  initialPrompt?: string;
}) {
  const [prompt, setPrompt] = React.useState(initialPrompt ?? "Summarize workshop notes");
  const [answer, setAnswer] = React.useState(() => responseFor(initialPrompt ?? "Summarize workshop notes", workshop));

  React.useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
      setAnswer(responseFor(initialPrompt, workshop));
    }
  }, [initialPrompt, workshop]);

  const run = (value = prompt) => {
    setPrompt(value);
    setAnswer(responseFor(value, workshop));
  };

  return (
    <Card>
      <CardHeader className="pb-3"><div className="flex items-center justify-between"><CardTitle className="flex items-center gap-2"><Bot className="h-4 w-4 text-primary" />Discovery Assistant</CardTitle><Badge variant="secondary"><Sparkles className="mr-1 h-3 w-3" />Local</Badge></div></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">{prompts.map((item) => <button key={item} type="button" onClick={() => run(item)} className="rounded-full border px-3 py-1.5 text-[0.72rem] font-medium transition hover:border-primary/35 hover:bg-accent">{item}</button>)}</div>
        <Textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} className="min-h-[64px]" />
        <Button size="sm" onClick={() => run()}><Sparkles className="mr-1.5 h-3.5 w-3.5" />Generate local draft</Button>
        <Textarea value={answer} onChange={(event) => setAnswer(event.target.value)} className="min-h-[125px]" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => onAddBrainstorm(answer)}><ClipboardPlus className="mr-1 h-3.5 w-3.5" />Brainstorm note</Button>
          <Button size="sm" variant="outline" onClick={() => onAddImprovement(answer)}><Lightbulb className="mr-1 h-3.5 w-3.5" />Improvement area</Button>
          <Button size="sm" variant="outline" onClick={() => onAddFollowUp(answer)}><MessageCircleQuestion className="mr-1 h-3.5 w-3.5" />Follow-up</Button>
          <Button size="sm" variant="outline" onClick={() => onAddReportSummary(answer)}><FileText className="mr-1 h-3.5 w-3.5" />Report summary</Button>
        </div>
      </CardContent>
    </Card>
  );
}
