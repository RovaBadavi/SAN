import type { ReactNode } from "react";
import { FileText, Printer, Quote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { navigate } from "@/lib/navigation";
import { getAssessment } from "@/services/assessmentService";
import { getAcceptedRoadmap, groupRoadmapByHorizon, roadmapHorizons } from "@/services/roadmapService";
import { getCategoryScore, getMaturityLevel, getOverallScore, getSkippedQuestions, ratingLabels } from "@/services/scoringService";
import { getTranscriptSegments } from "@/services/transcriptionService";
import { getArchitectureProfile, getReferenceArchitecture } from "@/services/architectureService";
import GanttRoadmap from "./GanttRoadmap";
import { NotFound, PageHeader, PriorityBadge } from "./shared";
import ArchitectureGapView from "./ArchitectureGapView";

export default function ReportPreview({ id }: { id: string }) {
  const assessment = getAssessment(id);
  if (!assessment) return <NotFound title="Assessment report not found" />;
  if (!assessment.findingsReviewComplete) {
    return (
      <div className="page-shell">
        <PageHeader kicker="Review required" title={`${assessment.clientName} · Report`} description="Finalize Findings Review before creating the print-ready assessment report." back={{ label: "Assessment", route: `#/assessment/${assessment.id}` }} />
        <Card><CardContent className="p-8 text-center"><FileText className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-3 font-semibold">Final report is held at the review gate</h2><p className="mx-auto mt-1 max-w-xl text-sm leading-6 text-muted-foreground">Only accepted or edited findings, recommendations, and roadmap candidates can enter the final report.</p><Button className="mt-4" onClick={() => navigate(`#/findings-review/${assessment.id}`)}>Open Findings Review</Button></CardContent></Card>
      </div>
    );
  }
  const score = getOverallScore(assessment);
  const gaps = (assessment.gaps ?? []).filter((item) => item.state === "Accepted" || item.state === "Edited");
  const recommendations = (assessment.recommendations ?? []).filter((item) => item.state === "Accepted" || item.state === "Edited");
  const roadmap = getAcceptedRoadmap(assessment);
  const grouped = groupRoadmapByHorizon(roadmap);
  const skipped = getSkippedQuestions(assessment);
  const transcript = getTranscriptSegments(id);
  const architectureProfile = getArchitectureProfile(assessment.architectureProfileId);
  const referenceArchitecture = getReferenceArchitecture(assessment.referenceArchitectureId);

  const executiveSummary = score
    ? `${assessment.clientName} achieved an overall maturity score of ${score.toFixed(1)} (${getMaturityLevel(score)}). The reviewed output prioritizes ${gaps.slice(0, 3).map((item) => item.title).join(", ") || "the accepted improvement areas"} and translates accepted recommendations into a phased delivery roadmap.`
    : `The assessment captured reviewed qualitative findings for ${assessment.clientName}. Scored questions were limited, so the report emphasizes accepted evidence, recommendations, and roadmap actions.`;

  return (
    <div className="page-shell">
      <PageHeader kicker="Report preview" title={`${assessment.clientName} · ${assessment.siteName}`} description="Print-ready assessment report containing accepted findings and recommendations only." back={{ label: "Roadmap", route: `#/roadmap/${assessment.id}` }} actions={<Button onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print / Export Report</Button>} />
      <article className="mx-auto max-w-5xl space-y-4 bg-card print:bg-white print:text-slate-900">
        <Card id="engagement-details" className="print-card scroll-mt-24 overflow-hidden">
          <div className="border-b bg-gradient-to-r from-emerald-950 to-emerald-700 p-7 text-white print:bg-emerald-900">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100">Smart Audit Navigator</p><h1 className="mt-3 text-2xl font-semibold">Digital Maturity Assessment Report</h1><p className="mt-2 text-sm text-emerald-100">{assessment.clientName} · {assessment.siteName}</p></div><FileText className="h-9 w-9 text-emerald-100" /></div>
          </div>
          <CardContent className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {["Sector", "Sector Focus / Sub-segment", "Region", "Country", "Workshop date", "Consultant", "Assessment mode"].map((label) => {
              const value = label === "Sector" ? assessment.sector : label === "Sector Focus / Sub-segment" ? (getEngagementSubSegment(assessment) ?? "Not specified") : label === "Region" ? assessment.region : label === "Country" ? assessment.country : label === "Workshop date" ? formatDate(assessment.workshopDate) : label === "Consultant" ? assessment.consultantName : assessment.mode;
              return <div key={label} className="rounded-lg border bg-muted/20 p-3 print:bg-white"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>;
            })}
            <div className="rounded-lg border bg-muted/20 p-3 print:bg-white"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Overall score</p><p className="mt-1 text-xl font-semibold">{score?.toFixed(1) ?? "—"} <span className="text-xs font-normal text-muted-foreground">/ 5</span></p></div>
            <div className="rounded-lg border bg-muted/20 p-3 print:bg-white"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Maturity level</p><p className="mt-1 text-sm font-semibold">{score ? getMaturityLevel(score) : "Not scored"}</p></div>
            {architectureProfile ? <div className="rounded-lg border bg-muted/20 p-3 print:bg-white"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Client architecture</p><p className="mt-1 text-sm font-semibold">{architectureProfile.name}</p></div> : null}
            {referenceArchitecture ? <div className="rounded-lg border bg-muted/20 p-3 print:bg-white"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Reference architecture</p><p className="mt-1 text-sm font-semibold">{referenceArchitecture.name}</p></div> : null}
          </CardContent>
        </Card>

        <ReportSection id="executive-summary" title="Executive summary"><p className="text-sm leading-7">{executiveSummary}</p>{assessment.notes ? <p className="mt-3 rounded-lg bg-muted/35 p-3 text-xs leading-5 print:bg-slate-50">{assessment.notes}</p> : null}</ReportSection>

        <ReportSection id="results" title="Selected categories and category scores"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{assessment.categories.map((category) => { const categoryScore = getCategoryScore(category); return <div key={category.id} className="rounded-lg border p-3"><div className="flex items-start justify-between gap-2"><h3 className="text-xs font-semibold leading-5">{category.name}</h3><PriorityBadge priority={category.priority} /></div><p className="mt-2 text-xl font-semibold">{categoryScore?.toFixed(1) ?? "—"}</p><p className="mt-1 text-[0.7rem] text-muted-foreground">{categoryScore ? getMaturityLevel(categoryScore) : "Not scored"}</p>{category.reviewEvidenceSummary || category.notes ? <p className="mt-2 text-xs leading-5 text-muted-foreground print:text-slate-600">{category.reviewEvidenceSummary || category.notes}</p> : null}</div>; })}</div><div className="mt-3 flex flex-wrap gap-2">{Object.entries(ratingLabels).map(([value, label]) => <Badge key={value} variant="outline">{value} · {label}</Badge>)}</div></ReportSection>

        <ReportSection id="findings" title="Accepted gaps"><div className="space-y-3">{gaps.length ? gaps.map((gap, index) => <div key={gap.id} className="rounded-lg border p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-primary">Gap {index + 1} · {gap.category}</p><h3 className="mt-1 text-sm font-semibold">{gap.title}</h3></div><PriorityBadge priority={gap.severity} /></div><p className="mt-2 text-xs leading-5">{gap.description}</p><div className="mt-3 rounded-md bg-muted/35 p-2 text-xs leading-5 print:bg-slate-50"><strong>Evidence:</strong> {gap.evidence}</div><div className="mt-2 flex flex-wrap gap-2">{gap.sourceQuestionCode ? <Badge variant="outline">Question {gap.sourceQuestionCode}</Badge> : null}{gap.sourceQuestionTitle ? <Badge variant="outline">{gap.sourceQuestionTitle}</Badge> : null}{gap.architectureLayer ? <Badge variant="outline">{gap.architectureLayer}</Badge> : null}{gap.transcriptSource ? <Badge variant="outline"><Quote className="mr-1 h-3 w-3" />{gap.transcriptSource}</Badge> : null}</div></div>) : <p className="text-sm text-muted-foreground">No gaps were accepted during review.</p>}</div></ReportSection>

        {assessment.architectureProfileId ? <ReportSection id="architecture-findings" title="Accepted architecture mappings and gaps"><ArchitectureGapView assessmentId={assessment.id} profileId={assessment.architectureProfileId} acceptedOnly /></ReportSection> : null}

        <ReportSection id="recommendations" title="Accepted recommendations"><div className="space-y-3">{recommendations.length ? recommendations.map((item, index) => <div key={item.id} className="rounded-lg border p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-primary">Recommendation {index + 1} · {item.category}</p><p className="mt-1 text-sm font-semibold leading-6">{item.text}</p></div><PriorityBadge priority={item.priority} /></div><p className="mt-2 text-xs leading-5 text-muted-foreground print:text-slate-600">{item.rationale}</p></div>) : <p className="text-sm text-muted-foreground">No recommendations were accepted during review.</p>}</div></ReportSection>

        <ReportSection title="Evidence notes and transcript references"><div className="grid gap-3 lg:grid-cols-2"><div className="space-y-2">{assessment.categories.flatMap((category) => category.questions.filter((question) => question.evidence || question.notes).map((question) => ({ category: category.name, question }))).slice(0, 12).map(({ category, question }) => <div key={question.id} className="rounded-lg border p-3"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">{category}{question.code ? ` · Question ${question.code}` : ""}</p><p className="mt-1 text-xs font-semibold leading-5">{question.title || question.text}</p>{question.observation ? <p className="mt-1 text-xs leading-5"><strong>Current state:</strong> {question.observation}</p> : null}{question.evidence ? <p className="mt-1 text-xs leading-5"><strong>Evidence:</strong> {question.evidence}</p> : null}{question.notes ? <p className="mt-1 text-xs leading-5 text-muted-foreground print:text-slate-600"><strong>Notes:</strong> {question.notes}</p> : null}</div>)}</div><div className="space-y-2">{transcript.slice(0, 10).map((segment) => <div key={segment.id} className="rounded-lg border p-3"><div className="flex justify-between text-[0.7rem] text-muted-foreground"><span>{segment.linkedQuestionCode ? `Question ${segment.linkedQuestionCode}` : segment.speakerLabel || "Meeting transcript"}</span><span>{segment.timestamp}</span></div><p className="mt-1 text-xs leading-5">{segment.text}</p></div>)}{!transcript.length ? <p className="text-sm text-muted-foreground">No transcript references are linked.</p> : null}</div></div></ReportSection>

        <ReportSection id="roadmap" title="Roadmap phases"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{roadmapHorizons.map((horizon) => <div key={horizon} className="rounded-lg border p-3"><p className="text-xs font-semibold">{horizon}</p><p className="mt-1 text-[0.7rem] text-muted-foreground">{grouped[horizon].length} initiative{grouped[horizon].length === 1 ? "" : "s"}</p><div className="mt-2 space-y-1">{grouped[horizon].map((item) => <p key={item.id} className="text-xs leading-5">• {item.initiative}</p>)}</div></div>)}</div></ReportSection>

        {roadmap.length ? <ReportSection title="Compact Gantt summary"><GanttRoadmap items={roadmap} compact /></ReportSection> : null}

        <ReportSection title="Skipped questions with reasons"><div className="space-y-2">{skipped.length ? skipped.map((question) => <div key={question.id} className="rounded-lg border p-3"><div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold leading-5">{question.code ? `${question.code} · ` : ""}{question.title || question.text}</p><Badge variant="outline">{question.category}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{question.skipReason || "No reason provided"}</p></div>) : <p className="text-sm text-muted-foreground">No questions were skipped.</p>}</div></ReportSection>

        <ReportSection id="appendix" title="Appendix comments"><p className="text-xs leading-5 text-muted-foreground print:text-slate-600">This report reflects the selected assessment scope and the consultant’s completed Findings Review. Rejected and pending drafts are not included. Industry intelligence is contextual only and does not affect maturity scoring.</p>{assessment.categories.map((category) => category.notes ? <p key={category.id} className="mt-2 text-xs leading-5"><strong>{category.name}:</strong> {category.notes}</p> : null)}</ReportSection>
      </article>
    </div>
  );
}

function ReportSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return <Card id={id} className="print-card scroll-mt-24"><CardContent className="p-5"><h2 className="mb-3 border-b pb-2 text-base font-semibold">{title}</h2>{children}</CardContent></Card>;
}
