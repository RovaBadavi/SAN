import type { ReactNode } from "react";
import { FileText, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { getDiscoveryWorkshop } from "@/services/discoveryWorkshopService";
import { getTranscriptSegments } from "@/services/transcriptionService";
import { NotFound, PageHeader, PriorityBadge } from "./shared";

export default function DiscoveryWorkshopReport({ id }: { id: string }) {
  const workshop = getDiscoveryWorkshop(id);
  if (!workshop) return <NotFound title="Discovery Workshop report not found" />;
  const transcript = getTranscriptSegments(id);
  const themes = workshop.brainstorming.reduce<Record<string, number>>((acc, note) => ({ ...acc, [note.tag]: (acc[note.tag] ?? 0) + 1 }), {});

  return (
    <div className="page-shell">
      <PageHeader kicker="Discovery report" title={`${workshop.clientName} · ${workshop.siteName}`} description="Print-friendly workshop summary focused on customer context, priorities, gaps, and exploratory next steps." back={{ label: "Back to workshop", route: `#/discovery-workshop/${workshop.id}` }} actions={<Button onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print / Export Discovery Report</Button>} />
      <article className="mx-auto max-w-5xl space-y-4 bg-card p-0 print:bg-white print:text-slate-900">
        <Card className="print-card overflow-hidden">
          <div className="border-b bg-gradient-to-r from-emerald-950 to-emerald-700 p-6 text-white print:bg-emerald-900">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100">Smart Audit Navigator</p><h1 className="mt-3 text-2xl font-semibold">Discovery Workshop Report</h1><p className="mt-2 text-sm text-emerald-100">{workshop.clientName} · {workshop.siteName}</p></div><FileText className="h-8 w-8 text-emerald-100" /></div>
          </div>
          <CardContent className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {["Sector", "Sector Focus / Sub-segment", "Region", "Country", "Workshop date", "Facilitator", "Status"].map((label) => {
              const value = label === "Sector" ? workshop.sector : label === "Sector Focus / Sub-segment" ? (getEngagementSubSegment(workshop) ?? "Not specified") : label === "Region" ? workshop.region : label === "Country" ? workshop.country : label === "Workshop date" ? formatDate(workshop.workshopDate) : label === "Facilitator" ? workshop.facilitatorName : workshop.status;
              return <div key={label} className="rounded-lg border bg-muted/20 p-3 print:bg-white"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>;
            })}
            <div className="sm:col-span-2 lg:col-span-2 rounded-lg border bg-muted/20 p-3 print:bg-white"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Workshop purpose</p><p className="mt-1 text-sm leading-6">{workshop.purpose}</p></div>
          </CardContent>
        </Card>

        <ReportSection title="Topics discussed"><div className="grid gap-2 sm:grid-cols-2">{workshop.agenda.filter((item) => item.notes).map((topic) => <div key={topic.id} className="rounded-lg border p-3"><h3 className="text-sm font-semibold">{topic.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground print:text-slate-600">{topic.notes}</p></div>)}</div></ReportSection>

        <div className="grid gap-4 lg:grid-cols-2">
          <ReportSection title="Customer priorities"><div className="space-y-2">{workshop.priorities.map((priority) => <div key={priority.id} className="rounded-lg border p-3"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{priority.title}</h3><PriorityBadge priority={priority.importance} /></div><p className="mt-1 text-xs leading-5 text-muted-foreground print:text-slate-600">{priority.description}</p></div>)}</div></ReportSection>
          <ReportSection title="Key brainstorming themes"><div className="flex flex-wrap gap-2">{Object.entries(themes).map(([theme, count]) => <Badge key={theme} variant="secondary">{theme} · {count}</Badge>)}</div><div className="mt-3 space-y-2">{workshop.brainstorming.slice(0, 8).map((note) => <div key={note.id} className="flex gap-2 text-xs leading-5"><span className="font-semibold text-primary">{note.tag}</span><span>{note.text}</span></div>)}</div></ReportSection>
        </div>

        <ReportSection title="Current state summary"><div className="grid gap-2 sm:grid-cols-2">{Object.entries(workshop.currentState).filter(([, value]) => value).map(([key, value]) => <div key={key} className="rounded-lg border p-3"><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">{key.replace(/([A-Z])/g, " $1")}</p><p className="mt-1 text-xs leading-5">{value}</p></div>)}</div></ReportSection>

        <ReportSection title="Gap / improvement areas"><div className="space-y-3">{workshop.improvementAreas.map((area, index) => <div key={area.id} className="rounded-lg border p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-primary">Improvement area {index + 1}</p><h3 className="mt-1 text-sm font-semibold">{area.title}</h3></div><PriorityBadge priority={area.urgency} /></div><p className="mt-2 text-xs leading-5">{area.description}</p><div className="mt-3 grid gap-2 sm:grid-cols-2"><div className="rounded-md bg-muted/35 p-2 text-xs"><strong>Business impact:</strong> {area.businessImpact || "To be confirmed"}</div><div className="rounded-md bg-muted/35 p-2 text-xs"><strong>Owner / stakeholder:</strong> {area.owner || "To be confirmed"}</div></div>{area.evidence ? <p className="mt-2 text-xs leading-5 text-muted-foreground print:text-slate-600"><strong>Evidence:</strong> {area.evidence}</p> : null}</div>)}</div></ReportSection>

        <div className="grid gap-4 lg:grid-cols-2">
          <ReportSection title="Potential next steps"><ol className="space-y-2">{workshop.potentialNextSteps.map((item, index) => <li key={`${index}-${item}`} className="flex gap-3 text-xs leading-5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[0.65rem] font-semibold text-primary-foreground">{index + 1}</span><span>{item}</span></li>)}</ol></ReportSection>
          <ReportSection title="Follow-up questions"><ul className="space-y-2">{workshop.followUpQuestions.map((item, index) => <li key={`${index}-${item}`} className="rounded-lg border p-3 text-xs leading-5">{item}</li>)}</ul></ReportSection>
        </div>

        {workshop.reportSummary ? <ReportSection title="Report summary"><p className="text-sm leading-6">{workshop.reportSummary}</p></ReportSection> : null}
        <ReportSection title="Appendix notes"><p className="text-xs leading-5 text-muted-foreground print:text-slate-600">{transcript.length ? `${transcript.length} locally stored transcript segments informed the workshop record. Transcript excerpts are retained in the browser workspace and are not sent to public sources.` : "No transcript segments are linked to this workshop."}</p>{workshop.brainstorming.filter((note) => note.tag === "Question").length ? <div className="mt-3 space-y-1">{workshop.brainstorming.filter((note) => note.tag === "Question").map((note) => <p key={note.id} className="text-xs">• {note.text}</p>)}</div> : null}</ReportSection>
      </article>
    </div>
  );
}

function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return <Card className="print-card"><CardContent className="p-5"><h2 className="mb-3 border-b pb-2 text-base font-semibold">{title}</h2>{children}</CardContent></Card>;
}
