import * as React from "react";
import type { ReactNode } from "react";
import { ArrowRight, BarChart3, BookOpenCheck, Building2, CircleDollarSign, ClipboardCheck, Compass, Database, FileSearch, Layers3, Palette, SearchCheck, Settings2, ShieldAlert, Sparkles, TrendingUp, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getEngagementSubSegment, sectorSubSegments } from "@/data/sectorSubSegments";
import { navigate } from "@/lib/navigation";
import { getActionClientList } from "@/services/actionService";
import { getEngagements, getEngagementRoute } from "@/services/engagementService";
import { getPortfolioMetrics, getStatusDistribution } from "@/services/portfolioService";
import { getQuestionBank, getSubSegmentQuestionBank } from "@/services/questionBankService";
import { buildSearchIndex } from "@/services/searchIndexService";
import { getCpgFrameworkConfig, getDiscoveryDefaultTopics, getTheme } from "@/services/storageService";
import { filterCommercialPeriod, getCommercialRecords, type CommercialPeriod } from "@/services/commercialService";
import { getCriticalArchitectureAttention } from "@/services/architectureMappingService";
import type { Engagement, Role } from "@/types";
import { categories, sectors } from "@/types";
import { StatusBadge } from "./shared";
import CommercialMatrix from "./CommercialMatrix";
import CommercialValueFlow from "./CommercialValueFlow";

function HeroShell({ role, children }: { role: Role; children: ReactNode }) {
  const tone = role === "Manager"
    ? "border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-card to-teal-50/85 dark:border-emerald-900/70 dark:from-emerald-950/45 dark:via-card dark:to-teal-950/30"
    : role === "Consultant"
      ? "border-blue-200/80 bg-gradient-to-br from-blue-50 via-card to-cyan-50/85 dark:border-blue-900/70 dark:from-blue-950/45 dark:via-card dark:to-cyan-950/30"
      : "border-violet-200/80 bg-gradient-to-br from-violet-50 via-card to-slate-50/90 dark:border-violet-900/70 dark:from-violet-950/40 dark:via-card dark:to-slate-950/30";
  return <section className={`relative overflow-hidden rounded-2xl border p-5 shadow-card sm:p-6 lg:p-7 ${tone}`}>{children}</section>;
}

function ManagerHero() {
  const [period, setPeriod] = React.useState<CommercialPeriod>("All Time");
  const allCommercial = getCommercialRecords();
  const records = filterCommercialPeriod(allCommercial, period);
  const lowMaturity = getActionClientList("review-low-maturity-engagements");
  const architectureAttention = getCriticalArchitectureAttention();
  const submittedValue = records.reduce((sum, record) => sum + record.offerValueAED, 0);
  const translatedValue = records.filter((record) => record.currentStage === "Translated").reduce((sum, record) => sum + record.offerValueAED, 0);
  const retained = submittedValue ? Math.round((translatedValue / submittedValue) * 100) : 0;

  return (
    <HeroShell role="Manager">
      <div className="grid gap-5 xl:grid-cols-[minmax(250px,0.72fr)_minmax(0,2fr)] xl:items-start">
        <div className="flex h-full flex-col justify-between">
          <div>
            <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200"><TrendingUp className="mr-1.5 h-3.5 w-3.5" />Manager workspace</Badge>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Manager Portfolio Command Center</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Track cumulative commercial value, portfolio movement, maturity risk, sector intelligence, and architecture concerns from one executive workspace.</p>
          </div>

          <div className="mt-4">
            <label className="field-label">Commercial period</label>
            <div className="flex flex-wrap gap-1.5">{(["This Month", "This Quarter", "Year to Date", "All Time"] as CommercialPeriod[]).map((item) => <button key={item} type="button" onClick={() => setPeriod(item)} className={`rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold transition ${period === item ? "border-emerald-600 bg-emerald-600 text-white" : "bg-card/70 text-muted-foreground hover:border-emerald-300"}`}>{item}</button>)}</div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-200/70 bg-white/70 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/25">
            <div className="flex items-start gap-2"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" /><div><p className="text-xs font-semibold">Executive insight</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{records.length ? `${records.length} commercial record${records.length === 1 ? "" : "s"} are active in the selected period, with ${retained}% of submitted value translated. ${lowMaturity.length} low-maturity engagement${lowMaturity.length === 1 ? "" : "s"} and ${architectureAttention.length} architecture mapping concern${architectureAttention.length === 1 ? "" : "s"} require validation.` : "No commercial records match the selected period. Maturity and architecture attention remain available below."}</p></div></div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" onClick={() => navigate("#/clients/engaged")}><Users className="mr-2 h-4 w-4" />Open engaged clients</Button><Button size="sm" variant="outline" onClick={() => navigate("#/engagements")}>Review engagements</Button></div>
        </div>

        <div className="grid gap-3">
          <CommercialMatrix records={records} />
          <CommercialValueFlow records={records} period={period} />
        </div>
      </div>
    </HeroShell>
  );
}

const latestEngagementByClient = (engagements: Engagement[]) => {
  const clients = new Map<string, Engagement>();
  engagements.forEach((engagement) => {
    const current = clients.get(engagement.clientName);
    if (!current || new Date(engagement.updatedAt).getTime() > new Date(current.updatedAt).getTime()) clients.set(engagement.clientName, engagement);
  });
  return [...clients.values()].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
};

function ConsultantHero() {
  const engagements = getEngagements();
  const clients = latestEngagementByClient(engagements).slice(0, 3);
  const transcriptMatches = getActionClientList("review-transcript-themes");
  const findings = getActionClientList("complete-findings-review");
  const discovery = getActionClientList("follow-up-discovery-opportunities");
  const reports = getActionClientList("generate-ready-reports");
  const low = getActionClientList("review-low-maturity-engagements");

  const insights = [
    { label: "Low maturity themes", detail: low[0]?.reason ?? "No current low-maturity signal", route: "#/actions/review-low-maturity-engagements" },
    { label: "Transcript themes", detail: transcriptMatches[0]?.reason ?? "No unresolved transcript theme", route: "#/actions/review-transcript-themes" },
    { label: "Discovery workshop gaps", detail: discovery.length ? `${discovery.length} workshop follow-up candidate${discovery.length === 1 ? "" : "s"}` : "No workshop gap awaits opportunity follow-up", route: "#/actions/follow-up-discovery-opportunities" },
    { label: "Assessment follow-up", detail: findings.length ? `${findings.length} findings review${findings.length === 1 ? "" : "s"} pending` : "Findings reviews are current", route: "#/actions/complete-findings-review" },
  ];
  const opportunities = [
    { title: "Offers ready for follow-up", count: getActionClientList("review-offer-conversion").length, route: "#/actions/review-offer-conversion" },
    { title: "Discovery follow-up candidates", count: discovery.length, route: "#/actions/follow-up-discovery-opportunities" },
    { title: "Assessment-to-report items", count: reports.length, route: "#/actions/generate-ready-reports" },
  ];

  return (
    <HeroShell role="Consultant">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div><Badge className="border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-800 dark:bg-blue-950/70 dark:text-blue-200"><Compass className="mr-1.5 h-3.5 w-3.5" />Consultant workspace</Badge><h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Consultant Delivery Workspace</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Move client conversations from observations and workshop context into reviewed findings, opportunity follow-up, and customer-ready outputs.</p></div>
        <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => navigate("#/new-assessment")}><ClipboardCheck className="mr-2 h-4 w-4" />Start Assessment</Button><Button size="sm" variant="outline" onClick={() => navigate("#/discovery-workshop/new")}><Compass className="mr-2 h-4 w-4" />Start Workshop</Button></div>
      </div>

      <div className="mt-5 grid gap-3 xl:grid-cols-3">
        <Card className="overflow-hidden border-blue-200/80 bg-white/80 shadow-none dark:border-blue-900/60 dark:bg-card/80">
          <div className="border-b border-blue-200/70 bg-blue-100/75 px-4 py-3 dark:border-blue-900/60 dark:bg-blue-950/45"><div className="flex items-center gap-2"><FileSearch className="h-4 w-4 text-blue-700 dark:text-blue-300" /><p className="text-sm font-semibold">Client Insights</p></div></div>
          <div className="space-y-2 p-3">{insights.map((item) => <button key={item.label} type="button" onClick={() => navigate(item.route)} className="group flex w-full items-start gap-2 rounded-lg border bg-card/80 p-2.5 text-left transition hover:border-blue-300 hover:bg-blue-50/60 dark:hover:border-blue-800 dark:hover:bg-blue-950/30"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" /><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{item.label}</span><span className="mt-0.5 block truncate text-[0.7rem] text-muted-foreground">{item.detail}</span></span><ArrowRight className="mt-1 h-3.5 w-3.5 text-muted-foreground transition group-hover:translate-x-0.5" /></button>)}</div>
        </Card>

        <Card className="overflow-hidden border-teal-200/80 bg-white/80 shadow-none dark:border-teal-900/60 dark:bg-card/80">
          <div className="border-b border-teal-200/70 bg-teal-100/75 px-4 py-3 dark:border-teal-900/60 dark:bg-teal-950/45"><div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-teal-700 dark:text-teal-300" /><p className="text-sm font-semibold">Key Clients</p></div></div>
          <div className="space-y-2 p-3">{clients.map((engagement) => <button key={engagement.id} type="button" onClick={() => navigate(getEngagementRoute(engagement))} className="w-full rounded-lg border bg-card/80 p-2.5 text-left transition hover:border-teal-300 hover:bg-teal-50/60 dark:hover:border-teal-800 dark:hover:bg-teal-950/30"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-xs font-semibold">{engagement.clientName}</p><p className="mt-0.5 truncate text-[0.68rem] text-muted-foreground">{engagement.sector}{getEngagementSubSegment(engagement) ? ` · ${getEngagementSubSegment(engagement)}` : ""} · {engagement.region}</p></div><StatusBadge status={engagement.status} /></div><div className="mt-2 flex items-center justify-between text-[0.68rem]"><span className="text-muted-foreground">Next action</span><span className="font-semibold text-teal-800 dark:text-teal-300">{engagement.status === "Completed" ? "Review follow-up" : "Continue delivery"}</span></div></button>)}</div>
        </Card>

        <Card className="overflow-hidden border-amber-200/80 bg-white/80 shadow-none dark:border-amber-900/60 dark:bg-card/80">
          <div className="border-b border-amber-200/70 bg-amber-100/75 px-4 py-3 dark:border-amber-900/60 dark:bg-amber-950/45"><div className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-amber-700 dark:text-amber-300" /><p className="text-sm font-semibold">Opportunities</p></div></div>
          <div className="space-y-2 p-3">{opportunities.map((item) => <button key={item.title} type="button" onClick={() => navigate(item.route)} className="group flex w-full items-center gap-3 rounded-lg border bg-card/80 p-3 text-left transition hover:border-amber-300 hover:bg-amber-50/60 dark:hover:border-amber-800 dark:hover:bg-amber-950/30"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">{item.count}</span><span className="min-w-0 flex-1 text-xs font-semibold">{item.title}</span><ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition group-hover:translate-x-0.5" /></button>)}</div>
        </Card>
      </div>
    </HeroShell>
  );
}

function AdminHero() {
  const bank = getQuestionBank();
  const focused = getSubSegmentQuestionBank();
  const configuredQuestions = sectors.reduce((sum, sector) => sum + categories.reduce((inner, category) => inner + (bank[sector]?.[category]?.length ?? 0), 0), 0);
  const focusedCoverage = sectors.reduce((sum, sector) => sum + Object.keys(focused[sector] ?? {}).length, 0);
  const totalFocuses = Object.values(sectorSubSegments).flat().length;
  const cpg = getCpgFrameworkConfig();
  const agenda = getDiscoveryDefaultTopics();
  const searchDocs = buildSearchIndex();
  const theme = getTheme();
  const controls = [
    { icon: BookOpenCheck, title: "Question bank coverage", detail: `${configuredQuestions} sector/category questions`, route: "#admin-question-bank", tone: "violet" },
    { icon: Layers3, title: "Sector focus configuration", detail: `${focusedCoverage} of ${totalFocuses} focuses have custom overrides`, route: "#admin-question-bank", tone: "blue" },
    { icon: Settings2, title: "CPG and sector framework controls", detail: `${cpg.subSegments.length} CPG focus configurations`, route: "#admin-cpg-framework", tone: "emerald" },
    { icon: Compass, title: "Discovery Workshop defaults", detail: `${agenda.length} default agenda topics`, route: "#admin-discovery-defaults", tone: "amber" },
    { icon: Palette, title: "Appearance & Display", detail: `${theme === "dark" ? "Dark" : "Light"} workspace theme`, route: "#admin-appearance", tone: "slate" },
    { icon: SearchCheck, title: "Search index status", detail: `${searchDocs.length} local searchable records`, route: "#admin-storage", tone: "violet" },
  ];

  const scrollTo = (target: string) => {
    const id = target.replace(/^#/, "");
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <HeroShell role="Admin">
      <div className="grid gap-5 xl:grid-cols-[minmax(280px,0.78fr)_minmax(0,1.65fr)] xl:items-center">
        <div>
          <Badge className="border-violet-200 bg-violet-100 text-violet-800 dark:border-violet-800 dark:bg-violet-950/70 dark:text-violet-200"><Database className="mr-1.5 h-3.5 w-3.5" />Admin workspace</Badge>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Admin Configuration Center</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Review configuration health, framework coverage, workshop defaults, appearance, and the local search index without exposing workspace data.</p>
          <div className="mt-4 rounded-xl border border-violet-200/70 bg-white/70 p-3 dark:border-violet-900/70 dark:bg-violet-950/25"><div className="flex items-start gap-2"><Sparkles className="mt-0.5 h-4 w-4 text-violet-700 dark:text-violet-300" /><p className="text-xs leading-5 text-muted-foreground">Sector-wide questions provide a complete fallback. Optional focus-specific overrides are available for MMM, Water, CPG, and E&amp;C.</p></div></div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{controls.map((item) => {
          const tone = item.tone === "violet" ? "border-violet-200 bg-violet-50/70 text-violet-700 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-300" : item.tone === "blue" ? "border-blue-200 bg-blue-50/70 text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300" : item.tone === "emerald" ? "border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300" : item.tone === "amber" ? "border-amber-200 bg-amber-50/70 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300" : "border-slate-200 bg-slate-50/80 text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300";
          return <button key={item.title} type="button" onClick={() => scrollTo(item.route)} className={`group rounded-xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-soft ${tone}`}><div className="flex items-start justify-between gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/70 dark:bg-card/60"><item.icon className="h-4 w-4" /></span><ArrowRight className="h-3.5 w-3.5 opacity-60 transition group-hover:translate-x-0.5" /></div><p className="mt-2 text-xs font-semibold text-foreground">{item.title}</p><p className="mt-1 text-[0.68rem] leading-4 text-muted-foreground">{item.detail}</p></button>;
        })}</div>
      </div>
    </HeroShell>
  );
}

export default function RoleDashboardHero({ role }: { role: Role }) {
  if (role === "Manager") return <ManagerHero />;
  if (role === "Consultant") return <ConsultantHero />;
  return <AdminHero />;
}
