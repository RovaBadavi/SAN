import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getHashPath, navigate } from "@/lib/navigation";
import type { Role, Sector } from "@/types";
import { getActiveRole, setActiveRole } from "@/services/storageService";
import Dashboard from "@/components/blocks/Dashboard";
import Engagements from "@/components/blocks/Engagements";
import DiscoveryWorkshop from "@/components/blocks/DiscoveryWorkshop";
import DiscoveryWorkshopEditor from "@/components/blocks/DiscoveryWorkshopEditor";
import DiscoveryWorkshopReport from "@/components/blocks/DiscoveryWorkshopReport";
import NewAssessment from "@/components/blocks/NewAssessment";
import AssessmentQuestionnaire from "@/components/blocks/AssessmentQuestionnaire";
import FindingsReview from "@/components/blocks/FindingsReview";
import Results from "@/components/blocks/Results";
import Roadmap from "@/components/blocks/Roadmap";
import ReportPreview from "@/components/blocks/ReportPreview";
import ClientsEngaged from "@/components/blocks/ClientsEngaged";
import SectorAnalyticsDetail from "@/components/blocks/SectorAnalyticsDetail";
import GlobalSearch from "@/components/blocks/GlobalSearch";
import ActionClientList from "@/components/blocks/ActionClientList";
import { EmptyState } from "@/components/blocks/shared";
import { PageSectionLayout, type PageSectionItem } from "@/components/blocks/PageSectionSidebar";

const navItems = [
  { label: "Dashboard", route: "/dashboard" },
  { label: "Engagements", route: "/engagements" },
  { label: "Discovery Workshop", route: "/discovery-workshop" },
  { label: "New Assessment", route: "/new-assessment" },
];

function normalizePath(raw: string) {
  const [path, query] = raw.split("?");
  const withQuery = (target: string) => `${target}${query ? `?${query}` : ""}`;
  if (path === "/assessments" || path === "/timeline") return withQuery("/engagements");
  if (path === "/analytics/ENC" || path === "/analytics/OPG") return "/analytics/E%26C";
  if (path === "/analytics/EC") return "/analytics/E%26C";
  return raw || "/dashboard";
}

export default function App() {
  const [path, setPath] = React.useState(() => normalizePath(getHashPath()));
  const [role, setRole] = React.useState<Role>(() => getActiveRole());
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const initial = getHashPath();
    const normalized = normalizePath(initial);
    if (normalized !== initial) navigate(`#${normalized}`);
    else if (!window.location.hash) navigate("#/dashboard");
    const handler = () => {
      const raw = getHashPath();
      const next = normalizePath(raw);
      if (next !== raw) navigate(`#${next}`);
      else setPath(next);
      setMobileOpen(false);
    };
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  const changeRole = (next: Role) => {
    setRole(next);
    setActiveRole(next);
    if (!path.startsWith("/dashboard")) navigate("#/dashboard");
  };

  const basePath = path.split("?")[0];
  const isActive = (route: string) => basePath === route || (route === "/discovery-workshop" && basePath.startsWith("/discovery-workshop/"));

  return (
    <div className="min-h-screen">
      <header data-app-header="true" className="no-print sticky top-0 z-50 border-b bg-background/92 backdrop-blur-xl">
        <div className="mx-auto flex h-[66px] max-w-[1540px] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <button type="button" onClick={() => navigate("#/dashboard")} className="flex min-w-0 shrink-0 items-center gap-3 rounded-lg text-left focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold tracking-wide text-primary-foreground shadow-sm">SAN</span>
            <span className="hidden min-w-0 sm:block"><span className="block truncate text-sm font-semibold tracking-tight">Smart Audit Navigator</span><span className="block truncate text-[0.7rem] text-muted-foreground">Digital maturity workspace</span></span>
          </button>

          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex" aria-label="Primary navigation">
            {navItems.map((item) => <button key={item.route} type="button" onClick={() => navigate(`#${item.route}`)} className={cn("nav-link whitespace-nowrap", isActive(item.route) && "nav-link-active")}>{item.label}</button>)}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-2 lg:flex">
            <GlobalSearch />
            <div className="w-[132px]"><Select value={role} aria-label="Active role" onChange={(event) => changeRole(event.target.value as Role)} className="h-9 bg-card text-xs"><option>Manager</option><option>Consultant</option><option>Admin</option></Select></div>
          </div>

          <div className="ml-auto flex items-center gap-2 lg:hidden"><span className="hidden rounded-full bg-accent px-2.5 py-1 text-[0.7rem] font-semibold text-primary sm:inline">{role}</span><Button size="icon" variant="ghost" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation">{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</Button></div>
        </div>

        <AnimatePresence>{mobileOpen ? <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t bg-card lg:hidden"><div className="mx-auto max-w-[1540px] space-y-3 px-4 py-4 sm:px-6"><div className="grid gap-1 sm:grid-cols-2">{navItems.map((item) => <button key={item.route} type="button" onClick={() => navigate(`#${item.route}`)} className={cn("rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-accent", isActive(item.route) && "bg-accent text-primary")}>{item.label}</button>)}</div><div className="grid gap-3 border-t pt-3 sm:grid-cols-[1fr_180px]"><GlobalSearch /><Select value={role} aria-label="Active role" onChange={(event) => changeRole(event.target.value as Role)}><option>Manager</option><option>Consultant</option><option>Admin</option></Select></div></div></motion.div> : null}</AnimatePresence>
      </header>

      <main>
        <AnimatePresence mode="wait">
          <motion.div key={basePath} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>
            <RouteFrame path={basePath} role={role}><RouteView path={basePath} role={role} /></RouteFrame>
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="no-print border-t bg-card/50"><div className="mx-auto flex max-w-[1540px] flex-col justify-between gap-2 px-4 py-5 text-[0.72rem] text-muted-foreground sm:flex-row sm:px-6 lg:px-8"><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-primary" />Engagement data stays in this browser workspace.</span><span>Smart Audit Navigator · Digital maturity workspace</span></div></footer>
    </div>
  );
}

function RouteFrame({ path, role, children }: { path: string; role: Role; children: React.ReactNode }) {
  if (path === "/dashboard" || path.startsWith("/actions/")) return <>{children}</>;
  let sections: PageSectionItem[] = [];
  let accent: "manager" | "consultant" | "admin" | "assessment" | "discovery" | "analytics" = "assessment";
  let title = "Page sections";
  if (path === "/engagements") sections = [
    { id: "engagement-search", label: "Search and Filters" }, { id: "maturity-assessments", label: "Maturity Assessments" }, { id: "discovery-workshops", label: "Discovery Workshops" }, { id: "maturity-trends", label: "Maturity Trends" }, { id: "category-trends", label: "Category Trends" }, { id: "engagement-activity", label: "Engagement Activity" }, { id: "reports-roadmaps", label: "Reports and Roadmaps" },
  ];
  else if (path.startsWith("/discovery-workshop/") && path.endsWith("/report")) { accent = "discovery"; sections = [{ id: "executive-summary", label: "Executive Summary" }, { id: "engagement-details", label: "Engagement Details" }, { id: "findings", label: "Findings" }, { id: "architecture-findings", label: "Architecture Findings" }, { id: "recommendations", label: "Recommendations" }, { id: "appendix", label: "Appendix" }]; }
  else if (path.startsWith("/discovery-workshop/")) { accent = "discovery"; sections = [{ id: "workshop-overview", label: "Workshop Overview" }, { id: "agenda", label: "Agenda" }, { id: "notes", label: "Notes" }, { id: "customer-priorities", label: "Customer Priorities" }, { id: "current-state", label: "Current State" }, { id: "architecture", label: "Architecture" }, { id: "improvement-areas", label: "Improvement Areas" }, { id: "transcript", label: "Transcript" }, { id: "discovery-assistant", label: "Discovery Assistant" }, { id: "report", label: "Report" }]; }
  else if (path.startsWith("/findings-review/")) sections = [{ id: "score-review", label: "Score Review" }, { id: "draft-gaps", label: "Draft Gaps" }, { id: "architecture-gaps", label: "Architecture Gaps" }, { id: "draft-recommendations", label: "Draft Recommendations" }, { id: "roadmap-candidates", label: "Roadmap Candidates" }, { id: "review-summary", label: "Review Summary" }];
  else if (path.startsWith("/results/")) sections = [{ id: "overall-result", label: "Overall Result" }, { id: "category-results", label: "Category Results" }, { id: "accepted-gaps", label: "Accepted Gaps" }, { id: "architecture-gaps", label: "Architecture Gaps" }, { id: "recommendations", label: "Recommendations" }, { id: "evidence", label: "Evidence" }, { id: "next-steps", label: "Next Steps" }];
  else if (path.startsWith("/roadmap/")) sections = [{ id: "roadmap-overview", label: "Roadmap Overview" }, { id: "days-30", label: "30 Days" }, { id: "days-90", label: "90 Days" }, { id: "days-180", label: "180 Days" }, { id: "days-365", label: "365 Days" }, { id: "gantt-timeline", label: "Gantt Timeline" }];
  else if (path.startsWith("/analytics/")) { accent = "analytics"; sections = [{ id: "sector-overview", label: "Sector Overview" }, { id: "external-signals", label: "External Signals" }, { id: "region-comparison", label: "Region Comparison" }, { id: "country-comparison", label: "Country Comparison" }, { id: "category-analytics", label: "Category Analytics" }, { id: "sector-radar", label: "Sector Radar" }, { id: "customer-radar", label: "Customer Radar" }, { id: "insight-summary", label: "Insight Summary" }]; }
  else if (path.startsWith("/report/")) sections = [{ id: "executive-summary", label: "Executive Summary" }, { id: "engagement-details", label: "Engagement Details" }, { id: "results", label: "Results" }, { id: "findings", label: "Findings" }, { id: "recommendations", label: "Recommendations" }, { id: "roadmap", label: "Roadmap" }, { id: "appendix", label: "Appendix" }];
  if (!sections.length) return <>{children}</>;
  return <PageSectionLayout sections={sections} title={title} accent={accent}><div className="min-w-0">{children}</div></PageSectionLayout>;
}

function RouteView({ path, role }: { path: string; role: Role }) {
  if (path === "/dashboard") return <Dashboard role={role} />;
  if (path === "/engagements") return <Engagements />;
  if (path === "/discovery-workshop") return <DiscoveryWorkshop />;
  if (path === "/discovery-workshop/new") return <DiscoveryWorkshopEditor newMode />;
  if (path === "/new-assessment") return <NewAssessment />;
  if (path === "/clients/engaged") return <ClientsEngaged />;

  const discoveryReport = path.match(/^\/discovery-workshop\/([^/]+)\/report$/);
  if (discoveryReport) return <DiscoveryWorkshopReport id={decodeURIComponent(discoveryReport[1])} />;
  const discovery = path.match(/^\/discovery-workshop\/([^/]+)$/);
  if (discovery) return <DiscoveryWorkshopEditor id={decodeURIComponent(discovery[1])} />;
  const assessment = path.match(/^\/assessment\/([^/]+)$/);
  if (assessment) return <AssessmentQuestionnaire id={decodeURIComponent(assessment[1])} />;
  const findings = path.match(/^\/findings-review\/([^/]+)$/);
  if (findings) return <FindingsReview id={decodeURIComponent(findings[1])} />;
  const results = path.match(/^\/results\/([^/]+)$/);
  if (results) return <Results id={decodeURIComponent(results[1])} />;
  const roadmap = path.match(/^\/roadmap\/([^/]+)$/);
  if (roadmap) return <Roadmap id={decodeURIComponent(roadmap[1])} />;
  const report = path.match(/^\/report\/([^/]+)$/);
  if (report) return <ReportPreview id={decodeURIComponent(report[1])} />;
  const action = path.match(/^\/actions\/([^/]+)$/);
  if (action) return <ActionClientList actionId={decodeURIComponent(action[1])} />;
  const analytics = path.match(/^\/analytics\/(.+)$/);
  if (analytics) {
    const raw = decodeURIComponent(analytics[1]);
    const sector: Sector = raw === "EC" || raw === "E&C" ? "E&C" : raw === "MMM" || raw === "Water" || raw === "CPG" ? raw : "MMM";
    return <SectorAnalyticsDetail sector={sector} />;
  }

  return <div className="page-shell"><EmptyState title="Workspace route not found" description="Use the primary navigation to return to an available workspace area." actions={<Button onClick={() => navigate("#/dashboard")}>Open Dashboard</Button>} /></div>;
}
