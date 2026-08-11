import { AlertTriangle, BarChart3, Boxes, Cpu, FileCheck2, Gauge, ShieldAlert, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriorityBadge, StatusBadge } from "./shared";
import ManagerAnalyticsDashboard from "./ManagerAnalyticsDashboard";
import OperationalPortfolioView from "./OperationalPortfolioView";
import SectorIndustryComparison from "./SectorIndustryComparison";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { getActionClientList } from "@/services/actionService";
import { getEngagements } from "@/services/engagementService";
import { navigate } from "@/lib/navigation";
import { formatDate } from "@/lib/utils";
import type { ActionId, Priority } from "@/types";

const attentionDefinitions: Array<{
  id: ActionId;
  icon: typeof ShieldAlert;
  label: string;
  empty: string;
  priority: (count: number) => Priority;
  accent: string;
}> = [
  { id: "review-low-maturity-engagements", icon: Gauge, label: "Low maturity engagements", empty: "No engagement falls below the maturity threshold", priority: (count) => count ? "High" : "Low", accent: "border-l-rose-500 bg-rose-50/55 dark:bg-rose-950/20" },
  { id: "prioritize-high-priority-gaps", icon: AlertTriangle, label: "High priority gaps", empty: "No high priority gap is awaiting prioritization", priority: (count) => count ? "High" : "Low", accent: "border-l-amber-500 bg-amber-50/55 dark:bg-amber-950/20" },
  { id: "review-sector-gap", icon: BarChart3, label: "Sector intelligence gaps", empty: "Sector profiles are within the attention threshold", priority: (count) => count ? "Medium" : "Low", accent: "border-l-blue-500 bg-blue-50/55 dark:bg-blue-950/20" },
  { id: "review-cybersecurity-gaps", icon: ShieldCheck, label: "Repeated Cybersecurity gaps", empty: "No recurring Cybersecurity gap currently requires attention", priority: (count) => count ? "High" : "Low", accent: "border-l-fuchsia-500 bg-fuchsia-50/55 dark:bg-fuchsia-950/20" },
  { id: "review-urgent-discovery-improvements", icon: ShieldAlert, label: "Urgent discovery improvements", empty: "No Discovery Workshop has an urgent improvement area", priority: (count) => count ? "High" : "Low", accent: "border-l-orange-500 bg-orange-50/55 dark:bg-orange-950/20" },
  { id: "review-architecture-gaps", icon: Boxes, label: "Critical architecture gaps", empty: "No architecture mapping currently requires executive review", priority: (count) => count ? "High" : "Low", accent: "border-l-violet-500 bg-violet-50/55 dark:bg-violet-950/20" },
];

export default function ManagerWorkspace() {
  const engagements = getEngagements();
  const attention = attentionDefinitions.map((item) => {
    const matches = getActionClientList(item.id);
    const sectors = new Set(matches.map((match) => match.engagement.sector)).size;
    const detail = matches.length
      ? item.id === "review-sector-gap"
        ? `${sectors} sector profile${sectors === 1 ? "" : "s"} trail industry context`
        : item.id === "review-architecture-gaps"
          ? `${matches.length} engagement${matches.length === 1 ? "" : "s"} have architecture mappings requiring validation`
          : item.id === "review-cybersecurity-gaps"
            ? `${matches.length} engagement${matches.length === 1 ? "" : "s"} contain Cybersecurity maturity or finding concerns`
            : item.id === "review-urgent-discovery-improvements"
              ? `${matches.length} workshop${matches.length === 1 ? "" : "s"} include urgent improvement areas`
              : `${matches.length} client context${matches.length === 1 ? "" : "s"} require executive review`
      : item.empty;
    return { ...item, count: matches.length, detail };
  });

  return (
    <div className="mt-5 space-y-7">
      <section id="executive-attention" className="scroll-mt-24">
        <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div><p className="section-kicker">Executive attention items</p><h2 className="section-heading mt-1">Maturity, sector, discovery, Cybersecurity, and architecture signals</h2><p className="muted-copy mt-1">Open an item to see the clients and engagements that create the signal.</p></div>
          <Badge variant="secondary">{engagements.length} saved engagements</Badge>
        </div>
        <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {attention.map((item) => <button key={item.id} type="button" onClick={() => navigate(`#/actions/${item.id}`)} className={`group rounded-xl border border-l-2 p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring ${item.accent}`}><div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card/80 text-primary"><item.icon className="h-4 w-4" /></div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{item.label}</p><PriorityBadge priority={item.priority(item.count)} /></div><p className="mt-1 text-xs leading-5 text-muted-foreground">{item.detail}</p></div></div></button>)}
        </div>
      </section>

      <div id="operational-portfolio" className="scroll-mt-24"><OperationalPortfolioView /></div>
      <div id="manager-analytics" className="scroll-mt-24"><ManagerAnalyticsDashboard /></div>
      <div id="sector-industry" className="scroll-mt-24"><SectorIndustryComparison /></div>

      <section id="reports-handovers" className="scroll-mt-24">
        <div className="mb-3"><p className="section-kicker">Executive outputs</p><h2 className="section-heading mt-1">Recent Executive Reports / Handovers</h2></div>
        <Card className="overflow-hidden border-t-2 border-t-violet-500">
          <CardContent className="p-3">
            <div className="grid gap-2 lg:grid-cols-3">
              {engagements.filter((item) => item.reportStatus !== "Not Started").slice(0, 6).map((item) => (
                <button key={item.id} type="button" onClick={() => navigate(item.engagementType === "Maturity Assessment" ? `#/report/${item.id}` : `#/discovery-workshop/${item.id}/report`)} className="rounded-lg border bg-gradient-to-br from-violet-50/55 to-card p-3 text-left transition hover:border-violet-300 hover:shadow-sm dark:from-violet-950/20 dark:to-card">
                  <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{item.clientName}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{item.siteName} · {item.sector}{getEngagementSubSegment(item) ? ` · ${getEngagementSubSegment(item)}` : ""}</p></div><StatusBadge status={item.reportStatus} /></div>
                  <div className="mt-3 flex items-center justify-between text-[0.72rem] text-muted-foreground"><span>{item.engagementType}</span><span>{formatDate(item.updatedAt)}</span></div>
                </button>
              ))}
            </div>
            <div className="mt-3 flex justify-end"><Button variant="ghost" size="sm" onClick={() => navigate("#/engagements?reportStatus=Ready")}><FileCheck2 className="mr-2 h-4 w-4" />Open reports and handovers</Button></div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
