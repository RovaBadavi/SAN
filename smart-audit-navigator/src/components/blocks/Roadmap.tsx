import { ArrowRight, CalendarRange, FileText, Route } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { navigate } from "@/lib/navigation";
import { getAssessment } from "@/services/assessmentService";
import { getAcceptedRoadmap, groupRoadmapByHorizon, roadmapHorizons } from "@/services/roadmapService";
import { NotFound, PageHeader, PriorityBadge, StatusBadge } from "./shared";
import GanttRoadmap from "./GanttRoadmap";

const phaseDescriptions = {
  "30 Days": "Quick Wins",
  "90 Days": "Process Improvements",
  "180 Days": "Technology Enablement",
  "365 Days": "Strategic Transformation",
} as const;

export default function Roadmap({ id }: { id: string }) {
  const assessment = getAssessment(id);
  if (!assessment) return <NotFound title="Roadmap not found" />;
  if (!assessment.findingsReviewComplete) {
    return (
      <div className="page-shell">
        <PageHeader kicker="Review required" title={`${assessment.clientName} · Roadmap`} description="Finalize Findings Review before generating the accepted delivery roadmap." back={{ label: "Assessment", route: `#/assessment/${assessment.id}` }} />
        <Card><CardContent className="p-8 text-center"><Route className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-3 font-semibold">Complete Findings Review</h2><p className="mx-auto mt-1 max-w-xl text-sm leading-6 text-muted-foreground">Accept, reject, or edit draft gaps, recommendations, and roadmap candidates, then explicitly continue to Results.</p><Button className="mt-4" onClick={() => navigate(`#/findings-review/${assessment.id}`)}>Open Findings Review</Button></CardContent></Card>
      </div>
    );
  }
  const items = getAcceptedRoadmap(assessment);
  const grouped = groupRoadmapByHorizon(items);

  return (
    <div className="page-shell">
      <PageHeader kicker="Accepted improvement plan" title={`${assessment.clientName} · Roadmap`} description="Only accepted or edited roadmap candidates from Findings Review are included." back={{ label: "Results", route: `#/results/${assessment.id}` }} actions={<Button onClick={() => navigate(`#/report/${assessment.id}`)}><FileText className="mr-2 h-4 w-4" />Open Report<ArrowRight className="ml-2 h-4 w-4" /></Button>} />
      {items.length ? <>
        <section id="roadmap-overview" className="scroll-mt-24 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{roadmapHorizons.map((horizon, index) => <Card key={horizon}><CardContent className="p-4"><div className="flex items-start justify-between gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary"><CalendarRange className="h-4 w-4" /></span><Badge variant="outline">Phase {index + 1}</Badge></div><h2 className="mt-3 text-sm font-semibold">{horizon} / {phaseDescriptions[horizon]}</h2><p className="mt-1 text-xs text-muted-foreground">{grouped[horizon].length} accepted initiative{grouped[horizon].length === 1 ? "" : "s"}</p></CardContent></Card>)}</section>
        <section className="mt-6"><div className="mb-3"><p className="section-kicker">Phased initiatives</p><h2 className="section-heading mt-1">Roadmap by time horizon</h2></div><div className="grid gap-4 lg:grid-cols-2">{roadmapHorizons.map((horizon) => <Card id={`days-${horizon.split(" ")[0]}`} key={horizon} className="scroll-mt-24"><CardHeader className="pb-3"><div className="flex items-center justify-between"><CardTitle>{horizon} / {phaseDescriptions[horizon]}</CardTitle><Badge variant="secondary">{grouped[horizon].length}</Badge></div></CardHeader><CardContent className="space-y-2">{grouped[horizon].length ? grouped[horizon].map((item) => <div key={item.id} className="rounded-lg border bg-muted/20 p-3"><div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold">{item.initiative}</p><p className="mt-1 text-xs text-muted-foreground">{item.category}</p></div><PriorityBadge priority={item.priority} /></div><div className="mt-3 flex flex-wrap gap-2"><StatusBadge status={item.status} />{item.evidenceSource ? <Badge variant="outline">{item.evidenceSource}</Badge> : null}</div></div>) : <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">No accepted initiatives in this phase.</p>}</CardContent></Card>)}</div></section>
        <section id="gantt-timeline" className="scroll-mt-24 mt-6"><div className="mb-3"><p className="section-kicker">Compact delivery view</p><h2 className="section-heading mt-1">Gantt Roadmap</h2><p className="muted-copy mt-1">Responsive horizontal timeline with category, priority, status, and evidence source.</p></div><GanttRoadmap items={items} /></section>
      </> : <Card><CardContent className="p-8 text-center"><Route className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-3 font-semibold">No accepted roadmap candidates</h2><p className="mt-1 text-sm text-muted-foreground">Return to Findings Review and accept or edit roadmap candidates before generating the final roadmap.</p><Button className="mt-4" onClick={() => navigate(`#/findings-review/${assessment.id}`)}>Open Findings Review</Button></CardContent></Card>}
    </div>
  );
}
