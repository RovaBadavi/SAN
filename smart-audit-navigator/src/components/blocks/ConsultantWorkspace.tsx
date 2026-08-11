import { Bar, Doughnut } from "react-chartjs-2";
import { ArrowRight, ClipboardCheck, ClipboardList, Compass, FileText, ListChecks, MessageSquareText, PlayCircle, Route, Sparkles, WandSparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { compactChartOptions } from "@/lib/chart";
import { navigate } from "@/lib/navigation";
import { formatDate } from "@/lib/utils";
import { getActionClientList, getConsultantActionCards } from "@/services/actionService";
import { getEngagements } from "@/services/engagementService";
import { getStatusDistribution } from "@/services/portfolioService";
import { getAssessmentProgress, getOverallScore } from "@/services/scoringService";
import type { ActionId } from "@/types";
import RegionalAssessmentMap from "./RegionalAssessmentMap";
import ChatAssistant from "./ChatAssistant";
import { ActionCard, ProgressBar, StatusBadge } from "./shared";

const actionIcons: Partial<Record<ActionId, typeof PlayCircle>> = {
  "continue-in-progress-engagements": PlayCircle,
  "prepare-upcoming-workshops": Compass,
  "review-transcript-themes": MessageSquareText,
  "complete-findings-review": ClipboardCheck,
  "generate-ready-reports": FileText,
  "follow-up-discovery-opportunities": WandSparkles,
  "review-low-maturity-engagements": ClipboardList,
  "prioritize-high-priority-gaps": Sparkles,
  "review-pending-customer-inputs": ListChecks,
  "review-offer-conversion": Route,
  "review-reports-and-handovers": FileText,
  "review-sector-gap": Route,
};

export default function ConsultantWorkspace() {
  const engagements = getEngagements();
  const inProgress = engagements.filter((item) => item.status === "Draft" || item.status === "In Progress" || item.status === "High Risk");
  const statuses = getStatusDistribution(engagements);
  const latest = engagements[0];
  const reports = engagements.filter((item) => item.reportStatus === "Ready" || item.reportStatus === "Handed Over").slice(0, 4);
  const workshops = engagements.filter((item) => item.engagementType === "Discovery Workshop").slice(0, 3);

  const quickActions = [
    { icon: ClipboardList, label: "Start New Assessment", route: "#/new-assessment", tone: "border-t-emerald-500 bg-emerald-50/55 dark:bg-emerald-950/20" },
    { icon: Compass, label: "Start Discovery Workshop", route: "#/discovery-workshop/new", tone: "border-t-cyan-500 bg-cyan-50/55 dark:bg-cyan-950/20" },
    { icon: PlayCircle, label: "Continue Latest Engagement", route: latest ? (latest.engagementType === "Maturity Assessment" ? `#/assessment/${latest.id}` : `#/discovery-workshop/${latest.id}`) : "#/engagements", tone: "border-t-blue-500 bg-blue-50/55 dark:bg-blue-950/20" },
    { icon: ListChecks, label: "Open In-progress List", route: "#/actions/continue-in-progress-engagements", tone: "border-t-violet-500 bg-violet-50/55 dark:bg-violet-950/20" },
    { icon: FileText, label: "Generate Ready Reports", route: "#/actions/generate-ready-reports", tone: "border-t-amber-500 bg-amber-50/55 dark:bg-amber-950/20" },
  ];

  return (
    <div className="mt-5 space-y-7">
      <section id="client-insights" className="scroll-mt-24">
        <div className="mb-3"><p className="section-kicker">Quick actions</p><h2 className="section-heading mt-1">Continue client delivery</h2></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {quickActions.map((action) => <button key={action.label} type="button" onClick={() => navigate(action.route)} className={`group flex cursor-pointer items-center gap-3 rounded-xl border border-t-2 p-3 text-left shadow-card transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring ${action.tone}`}><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card/80 text-blue-700 dark:text-blue-300"><action.icon className="h-4 w-4" /></div><span className="min-w-0 flex-1 text-xs font-semibold leading-5">{action.label}</span><ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition group-hover:translate-x-0.5" /></button>)}
        </div>
      </section>

      <div id="regional-map" className="scroll-mt-24"><RegionalAssessmentMap /></div>

      <section id="in-progress-engagements" className="scroll-mt-24">
        <div className="mb-3 flex items-end justify-between gap-3"><div><p className="section-kicker">Resume delivery</p><h2 className="section-heading mt-1">Continue in-progress engagements</h2></div><Button variant="ghost" size="sm" onClick={() => navigate("#/actions/continue-in-progress-engagements")}>Open filtered list <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button></div>
        <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {inProgress.slice(0, 6).map((item) => {
            const progress = item.engagementType === "Maturity Assessment" ? getAssessmentProgress(item) : Math.min(100, 25 + item.agenda.filter((topic) => topic.notes).length * 8 + item.improvementAreas.length * 12);
            const focus = getEngagementSubSegment(item);
            return <button key={item.id} type="button" onClick={() => navigate(item.engagementType === "Maturity Assessment" ? `#/assessment/${item.id}` : `#/discovery-workshop/${item.id}`)} className="rounded-xl border border-t-2 border-t-blue-500 bg-gradient-to-br from-blue-50/60 to-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-soft dark:from-blue-950/20 dark:to-card"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{item.clientName}</p><p className="mt-1 truncate text-xs text-muted-foreground">{item.siteName} · {item.sector}{focus ? ` · ${focus}` : ""}</p></div><StatusBadge status={item.status} /></div><div className="mt-4"><ProgressBar value={progress} label={item.engagementType === "Maturity Assessment" ? "Questionnaire progress" : "Workshop capture progress"} compact /></div><div className="mt-3 flex items-center justify-between text-[0.72rem] text-muted-foreground"><span>{item.engagementType}</span><span>{formatDate(item.workshopDate)}</span></div></button>;
          })}
        </div>
      </section>

      <section id="key-clients" className="scroll-mt-24 grid gap-3 xl:grid-cols-12">
        <Card className="overflow-hidden border-t-2 border-t-cyan-500 xl:col-span-5">
          <CardHeader className="bg-cyan-50/60 pb-2 dark:bg-cyan-950/20"><CardTitle>Engagement workload</CardTitle></CardHeader>
          <CardContent className="pt-3"><div className="chart-box h-[250px]"><Doughnut data={{ labels: statuses.map((item) => item.status), datasets: [{ data: statuses.map((item) => item.count), backgroundColor: ["#d8b153", "#4d88c7", "#7c65c9", "#2c9b6e", "#d35c65"], borderWidth: 0 }] }} options={{ ...compactChartOptions, cutout: "62%", scales: undefined }} /></div></CardContent>
        </Card>
        <Card className="overflow-hidden border-t-2 border-t-teal-500 xl:col-span-7">
          <CardHeader className="bg-teal-50/60 pb-2 dark:bg-teal-950/20"><CardTitle>Assessment maturity by recent engagement</CardTitle></CardHeader>
          <CardContent className="pt-3"><div className="chart-box h-[250px]"><Bar data={{ labels: engagements.filter((item) => item.engagementType === "Maturity Assessment").slice(0, 6).map((item) => item.clientName), datasets: [{ label: "Overall score", data: engagements.filter((item) => item.engagementType === "Maturity Assessment").slice(0, 6).map((item) => item.engagementType === "Maturity Assessment" ? getOverallScore(item) : null), backgroundColor: "#279c8a", borderRadius: 7, maxBarThickness: 28 }] }} options={{ ...compactChartOptions, plugins: { ...compactChartOptions.plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { font: { size: 10 } } }, y: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: "rgba(148,163,184,.14)" } } } }} /></div></CardContent>
        </Card>
      </section>

      <section id="reports-roadmaps" className="scroll-mt-24 grid gap-3 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7">
          <div><p className="section-kicker">Outputs</p><h2 className="section-heading mt-1">Recent reports and roadmaps</h2></div>
          <Card className="overflow-hidden border-t-2 border-t-violet-500"><CardContent className="grid gap-2 p-3 sm:grid-cols-2">{reports.map((item) => <button key={item.id} type="button" onClick={() => navigate(item.engagementType === "Maturity Assessment" ? `#/report/${item.id}` : `#/discovery-workshop/${item.id}/report`)} className="rounded-lg border bg-violet-50/45 p-3 text-left transition hover:border-violet-300 hover:bg-violet-50 dark:bg-violet-950/15 dark:hover:border-violet-800"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold">{item.clientName}</p><p className="mt-1 text-[0.72rem] text-muted-foreground">{item.siteName}</p></div><StatusBadge status={item.reportStatus} /></div><p className="mt-3 text-[0.72rem] text-muted-foreground">{item.engagementType} · {formatDate(item.workshopDate)}</p></button>)}</CardContent></Card>
        </div>
        <div id="opportunities" className="scroll-mt-24 space-y-3 xl:col-span-5">
          <div><p className="section-kicker">Discovery</p><h2 className="section-heading mt-1">Workshop quick section</h2></div>
          <Card className="overflow-hidden border-t-2 border-t-amber-500"><CardContent className="space-y-2 p-3">{workshops.map((item) => item.engagementType === "Discovery Workshop" ? <button key={item.id} type="button" onClick={() => navigate(`#/discovery-workshop/${item.id}`)} className="flex w-full items-center gap-3 rounded-lg border bg-amber-50/40 p-3 text-left transition hover:border-amber-300 dark:bg-amber-950/15 dark:hover:border-amber-800"><Compass className="h-4 w-4 text-amber-700 dark:text-amber-300" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{item.clientName} · {item.siteName}</p><p className="mt-0.5 text-[0.72rem] text-muted-foreground">{item.improvementAreas.length} improvement areas · {item.priorities.length} priorities</p></div><StatusBadge status={item.status} /></button> : null)}<Button variant="outline" size="sm" className="w-full" onClick={() => navigate("#/actions/prepare-upcoming-workshops")}><Compass className="mr-2 h-4 w-4" />Prepare upcoming workshops</Button></CardContent></Card>
        </div>
      </section>

      <section id="consultant-action-center" className="scroll-mt-24">
        <div className="mb-3"><p className="section-kicker">Consultant action center</p><h2 className="section-heading mt-1">Filtered delivery actions</h2><p className="muted-copy mt-1">Open a card to see the relevant clients, why they match, and the next engagement step.</p></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {getConsultantActionCards().map((action) => {
            const Icon = actionIcons[action.id] ?? PlayCircle;
            const count = getActionClientList(action.id).length;
            return <ActionCard key={action.id} icon={<Icon className="h-4 w-4" />} title={action.title} description={action.description} route={action.route} badge={`${count}`} accent={action.accent} />;
          })}
        </div>
      </section>

      <div id="san-assistant" className="scroll-mt-24"><ChatAssistant /></div>
    </div>
  );
}
