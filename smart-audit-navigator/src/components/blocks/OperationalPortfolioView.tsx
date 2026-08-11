import { Bar, Doughnut } from "react-chartjs-2";
import { ArrowRight, CheckCircle2, Clock3, Handshake, MessageSquareWarning, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compactChartOptions } from "@/lib/chart";
import { getActionClientList } from "@/services/actionService";
import { getPortfolioMetrics, getStatusDistribution } from "@/services/portfolioService";

export default function OperationalPortfolioView() {
  const portfolio = getPortfolioMetrics();
  const statuses = getStatusDistribution();
  const pending = getActionClientList("review-pending-customer-inputs");
  const funnel = [portfolio.clients, portfolio.engaged, portfolio.assessments, portfolio.offers, portfolio.opportunities];
  const open = statuses.filter((item) => item.status === "Draft" || item.status === "In Progress" || item.status === "High Risk").reduce((sum, item) => sum + item.count, 0);
  const completed = statuses.filter((item) => item.status === "Completed" || item.status === "Report Ready").reduce((sum, item) => sum + item.count, 0);

  return (
    <section className="space-y-3">
      <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-r from-emerald-100/80 via-teal-50 to-card px-4 py-3 dark:border-emerald-900/70 dark:from-emerald-950/50 dark:via-teal-950/25 dark:to-card">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><p className="section-kicker">Operational portfolio view</p><h2 className="section-heading mt-1">Portfolio movement and delivery status</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">See how client activity moves through engagement, assessment, offer, opportunity, and handover stages.</p></div><Badge variant="secondary">{portfolio.engagements.length} saved engagements</Badge></div>
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="overflow-hidden border-t-2 border-t-emerald-500 xl:col-span-5">
          <CardHeader className="bg-emerald-50/70 pb-2 dark:bg-emerald-950/25"><CardTitle>Client engagement funnel</CardTitle></CardHeader>
          <CardContent className="pt-3"><div className="chart-box h-[235px]"><Bar data={{ labels: ["Clients", "Engaged", "Assessments", "Offers", "Opportunities"], datasets: [{ data: funnel, backgroundColor: ["#99d8c1", "#68c09d", "#34a376", "#148061", "#0c5c43"], borderRadius: 7, maxBarThickness: 30 }] }} options={{ ...compactChartOptions, plugins: { ...compactChartOptions.plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { font: { size: 10 } } }, y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "rgba(148,163,184,.13)" } } } }} /></div></CardContent>
        </Card>

        <Card className="overflow-hidden border-t-2 border-t-blue-500 xl:col-span-4">
          <CardHeader className="bg-blue-50/70 pb-2 dark:bg-blue-950/25"><CardTitle>Engagement status distribution</CardTitle></CardHeader>
          <CardContent className="pt-3"><div className="chart-box h-[235px]"><Doughnut data={{ labels: statuses.map((item) => item.status), datasets: [{ data: statuses.map((item) => item.count), backgroundColor: ["#d8b153", "#4d88c7", "#8066c8", "#2c9b6e", "#d35c65"], borderWidth: 0 }] }} options={{ ...compactChartOptions, cutout: "64%", scales: undefined, plugins: { ...compactChartOptions.plugins, legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, boxHeight: 7, font: { size: 9 }, padding: 9 } } } }} /></div></CardContent>
        </Card>

        <Card className="overflow-hidden border-t-2 border-t-amber-500 xl:col-span-3">
          <CardHeader className="bg-amber-50/70 pb-2 dark:bg-amber-950/25"><CardTitle>Operational status strip</CardTitle></CardHeader>
          <CardContent className="space-y-2 pt-3">
            <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50/65 p-3 dark:border-blue-900 dark:bg-blue-950/25"><Clock3 className="h-4 w-4 text-blue-700 dark:text-blue-300" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold">Open engagements</p><p className="text-[0.7rem] text-muted-foreground">Draft, in progress, or high risk</p></div><span className="text-lg font-semibold">{open}</span></div>
            <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/65 p-3 dark:border-emerald-900 dark:bg-emerald-950/25"><CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold">Completed / report ready</p><p className="text-[0.7rem] text-muted-foreground">Ready for output or follow-up</p></div><span className="text-lg font-semibold">{completed}</span></div>
            <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/65 p-3 dark:border-amber-900 dark:bg-amber-950/25"><MessageSquareWarning className="h-4 w-4 text-amber-700 dark:text-amber-300" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold">Pending customer input</p><p className="text-[0.7rem] text-muted-foreground">Evidence or unanswered dependencies</p></div><span className="text-lg font-semibold">{pending.length}</span></div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-teal-200/70 bg-gradient-to-r from-teal-50/75 via-card to-violet-50/55 dark:border-teal-900/60 dark:from-teal-950/25 dark:via-card dark:to-violet-950/20">
        <CardContent className="p-3">
          <div className="grid gap-2 sm:grid-cols-5">
            {[
              { label: "Clients", value: portfolio.clients, icon: Users },
              { label: "Engaged", value: portfolio.engaged, icon: Handshake },
              { label: "Assessments", value: portfolio.assessments, icon: CheckCircle2 },
              { label: "Offers", value: portfolio.offers, icon: Clock3 },
              { label: "Opportunities", value: portfolio.opportunities, icon: ArrowRight },
            ].map((item, index, rows) => <div key={item.label} className="flex items-center gap-2 rounded-lg border bg-card/70 p-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-950/55 dark:text-teal-300"><item.icon className="h-4 w-4" /></span><div><p className="text-[0.68rem] text-muted-foreground">{item.label}</p><p className="text-sm font-semibold">{item.value}</p></div>{index < rows.length - 1 ? <ArrowRight className="ml-auto hidden h-3.5 w-3.5 text-muted-foreground sm:block" /> : null}</div>)}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
