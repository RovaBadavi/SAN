import { Bar } from "react-chartjs-2";
import { ArrowRight, FileText, Quote, Route, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compactChartOptions } from "@/lib/chart";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { navigate } from "@/lib/navigation";
import { getAssessment } from "@/services/assessmentService";
import { getCategoryScore, getMaturityLevel, getOverallScore, getSkippedQuestions, ratingLabels } from "@/services/scoringService";
import { getTranscriptSegments } from "@/services/transcriptionService";
import { NotFound, PageHeader, PriorityBadge, StatusBadge } from "./shared";
import ArchitectureGapView from "./ArchitectureGapView";

export default function Results({ id }: { id: string }) {
  const assessment = getAssessment(id);
  if (!assessment) return <NotFound title="Assessment results not found" />;
  const score = getOverallScore(assessment);
  const level = score ? getMaturityLevel(score) : "Not scored";
  const acceptedGaps = (assessment.gaps ?? []).filter((item) => item.state === "Accepted" || item.state === "Edited");
  const acceptedRecommendations = (assessment.recommendations ?? []).filter((item) => item.state === "Accepted" || item.state === "Edited");
  const skipped = getSkippedQuestions(assessment);
  const transcript = getTranscriptSegments(id);
  const categoryScores = assessment.categories.map((category) => ({ category, score: getCategoryScore(category) }));

  return (
    <div className="page-shell">
      <PageHeader kicker="Reviewed results" title={`${assessment.clientName} · Results`} description={`${assessment.siteName} · ${assessment.sector}${getEngagementSubSegment(assessment) ? ` · ${getEngagementSubSegment(assessment)}` : ""} · Accepted findings only`} back={{ label: "Findings Review", route: `#/findings-review/${assessment.id}` }} actions={<><Button variant="outline" onClick={() => navigate(`#/report/${assessment.id}`)}><FileText className="mr-2 h-4 w-4" />Report</Button><Button onClick={() => navigate(`#/roadmap/${assessment.id}`)}><Route className="mr-2 h-4 w-4" />Roadmap<ArrowRight className="ml-2 h-4 w-4" /></Button></>} />

      {!assessment.findingsReviewComplete ? <Card className="mb-4 border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"><CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Findings review is not finalized</p><p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Only currently accepted or edited items appear here.</p></div><Button size="sm" variant="outline" onClick={() => navigate(`#/findings-review/${assessment.id}`)}>Complete review</Button></CardContent></Card> : null}

      <section id="overall-result" className="scroll-mt-24 grid gap-4 lg:grid-cols-[310px_1fr]">
        <Card className="overflow-hidden"><CardContent className="p-5"><div className="relative mx-auto flex h-48 w-48 items-center justify-center rounded-full" style={{ background: `conic-gradient(#0c5c43 ${(score ?? 0) / 5 * 360}deg, rgba(148,163,184,.18) 0deg)` }}><div className="flex h-36 w-36 flex-col items-center justify-center rounded-full bg-card"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Overall maturity</p><p className="mt-1 text-4xl font-semibold">{score?.toFixed(1) ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">out of 5</p></div></div><div className="mt-4 text-center"><Badge variant={level === "High maturity" ? "success" : level === "Medium maturity" ? "warning" : "danger"}>{level}</Badge><p className="mt-3 text-xs leading-5 text-muted-foreground">Calculated from scored questions in selected categories. Skipped and unscored questions are excluded.</p></div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle>Category average scores</CardTitle></CardHeader><CardContent><div className="chart-box h-[290px]"><Bar data={{ labels: categoryScores.map((item) => item.category.name), datasets: [{ label: "Maturity", data: categoryScores.map((item) => item.score), backgroundColor: categoryScores.map((item) => (item.score ?? 0) <= 2 ? "#c2524d" : (item.score ?? 0) <= 3.5 ? "#d59a2f" : "#0c5c43"), borderRadius: 7, maxBarThickness: 34 }] }} options={{ ...compactChartOptions, plugins: { ...compactChartOptions.plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { font: { size: 10 } } }, y: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: "rgba(148,163,184,.14)" } } } }} /></div></CardContent></Card>
      </section>

      <section id="category-results" className="scroll-mt-24 mt-6"><div className="mb-3"><p className="section-kicker">Category heat map</p><h2 className="section-heading mt-1">Selected category maturity</h2></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{categoryScores.map(({ category, score: categoryScore }) => <Card key={category.id} className={`${categoryScore !== null && categoryScore <= 2 ? "border-red-300 dark:border-red-900" : categoryScore !== null && categoryScore <= 3.5 ? "border-amber-300 dark:border-amber-900" : "border-emerald-300 dark:border-emerald-900"}`}><CardContent className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold leading-5">{category.name}</h3><PriorityBadge priority={category.priority} /></div><p className="mt-3 text-2xl font-semibold">{categoryScore?.toFixed(1) ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">{categoryScore ? getMaturityLevel(categoryScore) : "Not scored"}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${((categoryScore ?? 0) / 5) * 100}%` }} /></div>{category.reviewEvidenceSummary || category.notes ? <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted-foreground">{category.reviewEvidenceSummary || category.notes}</p> : null}</CardContent></Card>)}</div></section>

      <section id="accepted-gaps" className="scroll-mt-24 mt-6 grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Accepted key gaps</CardTitle></CardHeader><CardContent className="space-y-3">{acceptedGaps.length ? acceptedGaps.map((gap) => <div key={gap.id} className="rounded-lg border bg-muted/20 p-3"><div className="flex items-start justify-between gap-2"><div><h3 className="text-sm font-semibold">{gap.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{gap.description}</p></div><PriorityBadge priority={gap.severity} /></div><div className="mt-3 rounded-md bg-card p-2 text-xs leading-5"><strong>Evidence:</strong> {gap.evidence}</div><div className="mt-2 flex flex-wrap gap-2">{gap.sourceQuestionCode ? <Badge variant="outline">Question {gap.sourceQuestionCode}</Badge> : null}{gap.sourceQuestionTitle ? <Badge variant="outline">{gap.sourceQuestionTitle}</Badge> : null}{gap.architectureLayer ? <Badge variant="outline">{gap.architectureLayer}</Badge> : null}{gap.transcriptSource ? <Badge variant="outline"><Quote className="mr-1 h-3 w-3" />{gap.transcriptSource}</Badge> : null}</div></div>) : <p className="text-sm text-muted-foreground">No gaps were accepted during review.</p>}</CardContent></Card>
        <Card id="recommendations" className="scroll-mt-24"><CardHeader><CardTitle>Accepted recommendations</CardTitle></CardHeader><CardContent className="space-y-3">{acceptedRecommendations.length ? acceptedRecommendations.map((item) => <div key={item.id} className="rounded-lg border bg-muted/20 p-3"><div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold leading-6">{item.text}</p><PriorityBadge priority={item.priority} /></div><p className="mt-2 text-xs leading-5 text-muted-foreground">{item.rationale}</p><div className="mt-2 flex gap-2"><Badge variant="secondary">{item.category}</Badge><StatusBadge status={item.state} /></div></div>) : <p className="text-sm text-muted-foreground">No recommendations were accepted during review.</p>}</CardContent></Card>
      </section>

      {assessment.architectureProfileId ? <section id="architecture-gaps" className="scroll-mt-24 mt-6"><ArchitectureGapView assessmentId={assessment.id} profileId={assessment.architectureProfileId} acceptedOnly /></section> : null}

      <section id="evidence" className="scroll-mt-24 mt-6 grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Evidence and transcript references</CardTitle></CardHeader><CardContent className="space-y-2">{transcript.length ? transcript.slice(0, 8).map((segment) => <div key={segment.id} className="rounded-lg border p-3"><div className="flex items-center justify-between text-[0.7rem] text-muted-foreground"><span>{segment.linkedQuestionCode ? `Question ${segment.linkedQuestionCode}` : segment.speakerLabel || "Meeting transcript"}</span><span>{segment.timestamp}</span></div><p className="mt-1 text-xs leading-5">{segment.text}</p></div>) : <p className="text-sm text-muted-foreground">No transcript references are linked to this assessment.</p>}</CardContent></Card>
        <Card><CardHeader><CardTitle>Skipped / Not Applicable</CardTitle></CardHeader><CardContent className="space-y-2">{skipped.length ? skipped.map((question) => <div key={question.id} className="rounded-lg border p-3"><div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold leading-5">{question.code ? `${question.code} · ` : ""}{question.title || question.text}</p><Badge variant="outline">{question.category}</Badge></div><p className="mt-1 text-xs text-muted-foreground">Reason: {question.skipReason || "Not provided"}</p></div>) : <p className="text-sm text-muted-foreground">No questions were skipped.</p>}</CardContent></Card>
      </section>

      <Card id="next-steps" className="scroll-mt-24 mt-6"><CardContent className="p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-primary" />Maturity rating scale</p><p className="mt-1 text-xs text-muted-foreground">1.0–2.0 Low · 2.1–3.5 Medium · 3.6–5.0 High</p></div><div className="flex flex-wrap gap-2">{Object.entries(ratingLabels).map(([value, label]) => <Badge key={value} variant="outline">{value} · {label}</Badge>)}</div></div></CardContent></Card>
    </div>
  );
}
