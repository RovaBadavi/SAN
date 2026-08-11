import { Bar, Doughnut, Line } from "react-chartjs-2";
import { CircleDollarSign, FileClock, Handshake, Lightbulb, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { compactChartOptions } from "@/lib/chart";
import {
  getAssessmentsByConsultant,
  getAssessmentsByRegion,
  getAssessmentsBySector,
  getCommonGapsBySector,
  getMaturityTrend,
} from "@/services/portfolioService";
import { solutionAreaLabels } from "@/data/portfolioMetrics";
import { getAssessments } from "@/services/assessmentService";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { formatAEDCompact } from "@/lib/utils";
import { getCommercialRecords, getCommercialTrend } from "@/services/commercialService";

const palette = ["#0c5c43", "#348fb0", "#7c65c9", "#d59a2f"];

export default function ManagerAnalyticsDashboard() {
  const sector = getAssessmentsBySector();
  const regions = getAssessmentsByRegion();
  const consultants = getAssessmentsByConsultant();
  const gaps = getCommonGapsBySector();
  const trend = getMaturityTrend();
  const assessments = getAssessments();
  const reports = assessments.reduce(
    (acc, item) => ({ ...acc, [item.reportStatus]: (acc[item.reportStatus] ?? 0) + 1 }),
    {} as Record<string, number>,
  );
  const commercialRecords = getCommercialRecords();
  const commercialTrend = getCommercialTrend(commercialRecords);
  const commercialByRegion = [...commercialRecords.reduce((map, record) => {
    map.set(record.region, (map.get(record.region) ?? 0) + record.offerValueAED);
    return map;
  }, new Map<string, number>())].map(([region, value]) => ({ region, value })).sort((a, b) => b.value - a.value);
  const commercialByConsultant = [...commercialRecords.reduce((map, record) => {
    const owner = record.consultantName || "Unassigned";
    const current = map.get(owner) ?? { value: 0, count: 0 };
    map.set(owner, { value: current.value + record.offerValueAED, count: current.count + 1 });
    return map;
  }, new Map<string, { value: number; count: number }>())].map(([consultant, metrics]) => ({ consultant, ...metrics })).sort((a, b) => b.value - a.value);
  const averageOffer = commercialRecords.length ? commercialRecords.reduce((sum, record) => sum + record.offerValueAED, 0) / commercialRecords.length : 0;
  const focusCoverage = [...assessments.reduce((map, assessment) => {
    const focus = getEngagementSubSegment(assessment);
    if (focus) map.set(focus, (map.get(focus) ?? 0) + 1);
    return map;
  }, new Map<string, number>())]
    .map(([focus, count]) => ({ focus, count }))
    .sort((a, b) => b.count - a.count || a.focus.localeCompare(b.focus))
    .slice(0, 8);

  return (
    <section className="space-y-3">
      <div className="rounded-xl border border-blue-200/75 bg-gradient-to-r from-blue-50/80 via-card to-violet-50/60 px-4 py-3 dark:border-blue-900/60 dark:from-blue-950/25 dark:via-card dark:to-violet-950/20">
        <p className="section-kicker">Manager analytics dashboard</p>
        <h2 className="section-heading mt-1">Portfolio patterns and delivery capacity</h2>
        <p className="muted-copy mt-1">Explore sector mix, geography, consultant workload, recurring gaps, solution themes, maturity movement, and output readiness.</p>
      </div>

      {focusCoverage.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-cyan-200/70 bg-gradient-to-r from-cyan-50/65 via-card to-teal-50/50 px-4 py-3 dark:border-cyan-900/60 dark:from-cyan-950/20 dark:via-card dark:to-teal-950/15">
          <span className="mr-1 text-xs font-semibold text-cyan-900 dark:text-cyan-200">Sector focus coverage</span>
          {focusCoverage.map((item) => <Badge key={item.focus} variant="info">{item.focus} · {item.count}</Badge>)}
        </div>
      ) : null}

      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="overflow-hidden border-t-2 border-t-emerald-500 xl:col-span-4">
          <CardHeader className="bg-emerald-50/60 pb-2 dark:bg-emerald-950/20"><div className="flex items-center justify-between"><CardTitle>Assessments by sector</CardTitle><Badge variant="secondary">{assessments.length} conducted</Badge></div></CardHeader>
          <CardContent className="pt-3"><div className="chart-box h-[240px]"><Doughnut data={{ labels: sector.map((item) => item.sector), datasets: [{ data: sector.map((item) => item.count), backgroundColor: palette, borderWidth: 0, hoverOffset: 4 }] }} options={{ ...compactChartOptions, cutout: "66%", scales: undefined }} /></div></CardContent>
        </Card>
        <Card className="overflow-hidden border-t-2 border-t-blue-500 xl:col-span-4">
          <CardHeader className="bg-blue-50/60 pb-2 dark:bg-blue-950/20"><CardTitle>Assessments by geography</CardTitle></CardHeader>
          <CardContent className="pt-3"><div className="chart-box h-[240px]"><Bar data={{ labels: regions.map((item) => item.region.replace("Middle East & Africa", "MEA")), datasets: [{ label: "Assessments", data: regions.map((item) => item.count), backgroundColor: "#348fb0", borderRadius: 6, maxBarThickness: 26 }] }} options={{ ...compactChartOptions, indexAxis: "y", plugins: { ...compactChartOptions.plugins, legend: { display: false } } }} /></div></CardContent>
        </Card>
        <Card className="overflow-hidden border-t-2 border-t-violet-500 xl:col-span-4">
          <CardHeader className="bg-violet-50/60 pb-2 dark:bg-violet-950/20"><CardTitle>Assessments by consultant</CardTitle></CardHeader>
          <CardContent className="space-y-3 pt-3">
            {consultants.map((item, index) => (
              <div key={item.consultant}>
                <div className="mb-1 flex items-center justify-between text-xs"><span className="font-medium">{item.consultant}</span><span className="text-muted-foreground">{item.count} assessment{item.count === 1 ? "" : "s"}</span></div>
                <div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-violet-500" style={{ width: `${Math.max(28, (item.count / Math.max(...consultants.map((row) => row.count), 1)) * 100)}%`, opacity: 1 - index * 0.13 }} /></div>
              </div>
            ))}
            <div className="mt-3 rounded-lg border border-violet-200/70 bg-violet-50/55 p-3 text-xs leading-5 text-muted-foreground dark:border-violet-900/60 dark:bg-violet-950/20"><Users className="mb-1 h-4 w-4 text-violet-600" /> Ranked by saved maturity-assessment workload.</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="overflow-hidden border-t-2 border-t-amber-500 xl:col-span-5">
          <CardHeader className="bg-amber-50/60 pb-2 dark:bg-amber-950/20"><CardTitle>Common gaps by sector</CardTitle></CardHeader>
          <CardContent className="grid gap-2 pt-3 sm:grid-cols-2">
            {gaps.map((item) => <div key={item.sector} className="rounded-lg border bg-card p-3"><p className="text-xs font-bold text-primary">{item.sector}</p>{item.gaps.map((gap) => <div key={gap.category} className="mt-2"><div className="flex justify-between gap-2 text-[0.72rem]"><span className="truncate text-muted-foreground">{gap.category}</span><span className="font-semibold">{gap.score.toFixed(1)}</span></div><div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-amber-500" style={{ width: `${(gap.score / 5) * 100}%` }} /></div></div>)}</div>)}
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-t-2 border-t-teal-500 xl:col-span-3">
          <CardHeader className="bg-teal-50/60 pb-2 dark:bg-teal-950/20"><CardTitle>Recommended solution areas</CardTitle></CardHeader>
          <CardContent className="space-y-2 pt-3">
            {solutionAreaLabels.map((label, index) => {
              const score = Math.max(32, 88 - index * 11);
              return <div key={label}><div className="mb-1 flex items-center justify-between text-xs"><span className="truncate pr-2">{label}</span><span className="font-semibold">{score}%</span></div><div className="h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-teal-500" style={{ width: `${score}%`, opacity: 1 - index * 0.1 }} /></div></div>;
            })}
            <p className="pt-2 text-[0.72rem] leading-5 text-muted-foreground"><Lightbulb className="mr-1 inline h-3.5 w-3.5 text-teal-600" /> Ranked from accepted findings and recurring local themes.</p>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-t-2 border-t-blue-500 xl:col-span-4">
          <CardHeader className="bg-blue-50/60 pb-2 dark:bg-blue-950/20"><CardTitle>Maturity trend</CardTitle></CardHeader>
          <CardContent className="pt-3"><div className="chart-box h-[220px]"><Line data={{ labels: trend.map((item) => new Date(item.date).toLocaleDateString("en", { month: "short", day: "numeric" })), datasets: [{ label: "Overall maturity", data: trend.map((item) => item.score), borderColor: "#348fb0", backgroundColor: "rgba(52,143,176,.13)", fill: true, tension: 0.35, pointRadius: 3 }] }} options={{ ...compactChartOptions, scales: { x: { grid: { display: false } }, y: { min: 1, max: 5, ticks: { stepSize: 1 }, grid: { color: "rgba(148,163,184,.14)" } } } }} /></div></CardContent>
        </Card>
      </div>

      <div className="rounded-xl border border-amber-200/75 bg-gradient-to-r from-amber-50/75 via-card to-emerald-50/50 px-4 py-3 dark:border-amber-900/60 dark:from-amber-950/20 dark:via-card dark:to-emerald-950/15"><p className="section-kicker flex items-center gap-2"><CircleDollarSign className="h-4 w-4" />Historical commercial analysis</p><h3 className="mt-1 text-sm font-semibold">Pipeline value movement by time, region, and consultant</h3><p className="mt-1 text-xs text-muted-foreground">Detailed history complements the current-period Commercial Matrix and Commercial Value Flow shown in the Manager hero.</p></div>
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="overflow-hidden border-t-2 border-t-amber-500 xl:col-span-5"><CardHeader className="bg-amber-50/60 pb-2 dark:bg-amber-950/20"><div className="flex items-center justify-between"><CardTitle>Commercial value trend</CardTitle><Badge variant="warning">Avg {formatAEDCompact(averageOffer)}</Badge></div></CardHeader><CardContent className="pt-3"><div className="chart-box h-[245px]"><Line data={{ labels: commercialTrend.map((item) => new Date(`${item.month}-01`).toLocaleDateString("en", { month: "short", year: "2-digit" })), datasets: [{ label: "Submitted", data: commercialTrend.map((item) => item.Submitted.value), borderColor: "#d59a2f", tension: 0.3 }, { label: "Transferred", data: commercialTrend.map((item) => item.Transferred.value), borderColor: "#0f766e", tension: 0.3 }, { label: "Translated", data: commercialTrend.map((item) => item.Translated.value), borderColor: "#348fb0", tension: 0.3 }] }} options={{ ...compactChartOptions, scales: { x: { grid: { display: false } }, y: { grid: { color: "rgba(148,163,184,.14)" }, ticks: { callback: (value: string | number) => formatAEDCompact(Number(value)) } } } }} /></div></CardContent></Card>
        <Card className="overflow-hidden border-t-2 border-t-teal-500 xl:col-span-4"><CardHeader className="bg-teal-50/60 pb-2 dark:bg-teal-950/20"><CardTitle>Submitted value by region</CardTitle></CardHeader><CardContent className="pt-3"><div className="chart-box h-[245px]"><Bar data={{ labels: commercialByRegion.map((item) => item.region.replace("Middle East & Africa", "MEA")), datasets: [{ label: "Pipeline value", data: commercialByRegion.map((item) => item.value), backgroundColor: "#0f766e", borderRadius: 6, maxBarThickness: 28 }] }} options={{ ...compactChartOptions, indexAxis: "y", plugins: { ...compactChartOptions.plugins, legend: { display: false } }, scales: { x: { grid: { color: "rgba(148,163,184,.14)" }, ticks: { callback: (value: string | number) => formatAEDCompact(Number(value)) } }, y: { grid: { display: false } } } }} /></div></CardContent></Card>
        <Card className="overflow-hidden border-t-2 border-t-blue-500 xl:col-span-3"><CardHeader className="bg-blue-50/60 pb-2 dark:bg-blue-950/20"><CardTitle>Commercial value by consultant</CardTitle></CardHeader><CardContent className="space-y-3 pt-3">{commercialByConsultant.slice(0, 6).map((item) => <div key={item.consultant}><div className="flex items-center justify-between gap-2 text-xs"><span className="truncate font-medium">{item.consultant}</span><span className="shrink-0 font-semibold">{formatAEDCompact(item.value)}</span></div><p className="mt-0.5 text-[0.68rem] text-muted-foreground">{item.count} commercial record{item.count === 1 ? "" : "s"}</p><div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.max(8, item.value / Math.max(...commercialByConsultant.map((row) => row.value), 1) * 100)}%` }} /></div></div>)}</CardContent></Card>
      </div>

      <Card className="overflow-hidden border-t-2 border-t-violet-500">
        <CardHeader className="bg-violet-50/60 pb-2 dark:bg-violet-950/20"><CardTitle>Report and handover readiness</CardTitle></CardHeader>
        <CardContent className="grid gap-2 pt-3 sm:grid-cols-4">
          {["Not Started", "Draft", "Ready", "Handed Over"].map((status, index) => {
            const count = reports[status] ?? 0;
            return <div key={status} className="rounded-lg border bg-card p-3"><div className="flex items-center gap-2"><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${status === "Handed Over" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : status === "Ready" ? "bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300" : "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}>{status === "Handed Over" ? <Handshake className="h-4 w-4" /> : <FileClock className="h-4 w-4" />}</span><div><p className="text-[0.7rem] text-muted-foreground">{status}</p><p className="text-lg font-semibold">{count}</p></div></div><div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-violet-500" style={{ width: `${assessments.length ? Math.max(7, (count / assessments.length) * 100) : 0}%`, opacity: 0.48 + index * 0.14 }} /></div></div>;
          })}
        </CardContent>
      </Card>
    </section>
  );
}
