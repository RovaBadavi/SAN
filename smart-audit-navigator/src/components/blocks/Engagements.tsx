import * as React from "react";
import { Bar, Line } from "react-chartjs-2";
import { Activity, CircleDollarSign, Compass, FileText, Filter, MessageSquareText, Route, Search, Trash2, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { compactChartOptions } from "@/lib/chart";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { navigate } from "@/lib/navigation";
import { formatAEDCompact, formatDate } from "@/lib/utils";
import type { CommercialRecord, CommercialStage, Engagement, EngagementStatus, EngagementType, Sector } from "@/types";
import { sectors } from "@/types";
import { deleteAssessment, saveAssessment } from "@/services/assessmentService";
import { deleteDiscoveryWorkshop, saveDiscoveryWorkshop } from "@/services/discoveryWorkshopService";
import { getEngagements } from "@/services/engagementService";
import { detectRepeatedThemes } from "@/services/contextualSearchService";
import { getCategoryMaturityAverages, getMaturityTrend } from "@/services/portfolioService";
import { getOverallScore } from "@/services/scoringService";
import { getCommercialRecordForEngagement } from "@/services/commercialService";
import CommercialDetailsEditor from "./CommercialDetailsEditor";
import { PageHeader, StatusBadge } from "./shared";

const allStatuses: EngagementStatus[] = ["Draft", "In Progress", "Report Ready", "Completed", "High Risk"];

export default function Engagements() {
  const [revision, setRevision] = React.useState(0);
  const engagements = React.useMemo(() => getEngagements(), [revision]);
  const hashParams = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  const [query, setQuery] = React.useState(hashParams.get("client") ?? "");
  const [type, setType] = React.useState<EngagementType | "">("");
  const [sector, setSector] = React.useState<Sector | "">((hashParams.get("sector") as Sector | null) ?? "");
  const [region, setRegion] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [status, setStatus] = React.useState<EngagementStatus | "">("");
  const [owner, setOwner] = React.useState("");
  const [subSegment, setSubSegment] = React.useState("");
  const [withTranscript, setWithTranscript] = React.useState(false);
  const [highAttention, setHighAttention] = React.useState(false);
  const [filtersOpen, setFiltersOpen] = React.useState(Boolean(hashParams.toString()));
  const [commercialStage, setCommercialStage] = React.useState<CommercialStage | "">((hashParams.get("commercialStage") as CommercialStage | null) ?? "");
  const [reportStatus, setReportStatus] = React.useState(hashParams.get("reportStatus") ?? "");
  const [commercialEngagement, setCommercialEngagement] = React.useState<Engagement | undefined>();

  const regions = [...new Set(engagements.map((item) => item.region))].sort();
  const countries = [...new Set(engagements.map((item) => item.country))].sort();
  const owners = [...new Set(engagements.map((item) => item.engagementType === "Maturity Assessment" ? item.consultantName : item.facilitatorName))].sort();
  const filtered = engagements.filter((item) => {
    const focus = getEngagementSubSegment(item) ?? "";
    const searchable = `${item.clientName} ${item.siteName} ${item.sector} ${focus} ${item.region} ${item.country} ${item.status} ${item.engagementType} ${item.engagementType === "Maturity Assessment" ? item.consultantName : item.facilitatorName}`.toLowerCase();
    const attention = item.status === "High Risk" || (item.engagementType === "Maturity Assessment" ? item.gaps?.some((gap) => gap.severity === "High") : item.improvementAreas.some((area) => area.urgency === "High"));
    return (!query || searchable.includes(query.toLowerCase()))
      && (!type || item.engagementType === type)
      && (!sector || item.sector === sector)
      && (!region || item.region === region)
      && (!country || item.country === country)
      && (!status || item.status === status)
      && (!owner || (item.engagementType === "Maturity Assessment" ? item.consultantName : item.facilitatorName) === owner)
      && (!subSegment || focus.toLowerCase().includes(subSegment.toLowerCase()))
      && (!withTranscript || item.transcriptSegmentIds.length > 0)
      && (!highAttention || attention)
      && (!reportStatus || item.reportStatus === reportStatus || (reportStatus === "Ready" && item.reportStatus === "Ready"))
      && (() => {
        if (!commercialStage) return true;
        const record = getCommercialRecordForEngagement(item.id);
        if (!record) return false;
        if (commercialStage === "Submitted") return true;
        if (commercialStage === "Transferred") return record.currentStage === "Transferred" || record.currentStage === "Translated";
        return record.currentStage === "Translated";
      })();
  });
  const assessments = filtered.filter((item) => item.engagementType === "Maturity Assessment");
  const workshops = filtered.filter((item) => item.engagementType === "Discovery Workshop");
  const trend = getMaturityTrend();
  const categories = getCategoryMaturityAverages();
  const themes = detectRepeatedThemes().slice(0, 6);

  const remove = (item: Engagement) => {
    if (!window.confirm(`Delete ${item.clientName} · ${item.siteName} from this browser workspace?`)) return;
    if (item.engagementType === "Maturity Assessment") deleteAssessment(item.id);
    else deleteDiscoveryWorkshop(item.id);
    setRevision((value) => value + 1);
  };

  const clearFilters = () => { setQuery(""); setType(""); setSector(""); setRegion(""); setCountry(""); setStatus(""); setOwner(""); setSubSegment(""); setWithTranscript(false); setHighAttention(false); setCommercialStage(""); setReportStatus(""); };

  const handleCommercialChange = (engagement: Engagement, record?: CommercialRecord) => {
    if (engagement.engagementType === "Maturity Assessment") {
      saveAssessment({
        ...engagement,
        commercialRecordId: record?.id,
        offerStatus: record ? (record.currentStage === "Translated" ? "Translated" : "Submitted") : "Not Started",
      });
    } else {
      saveDiscoveryWorkshop({ ...engagement, commercialRecordId: record?.id });
    }
    setRevision((value) => value + 1);
  };

  return (
    <div className="page-shell">
      <PageHeader kicker="Portfolio history" title="Engagements" description="Review assessment history, discovery workshops, reports, roadmaps, transcripts, and engagement activity." actions={<><Button variant="outline" onClick={() => navigate("#/discovery-workshop/new")}><Compass className="mr-2 h-4 w-4" />New Workshop</Button><Button onClick={() => navigate("#/new-assessment")}>New Assessment</Button></>} />

      <Card id="engagement-search" className="scroll-mt-24 mb-4"><CardContent className="p-3"><div className="flex items-center gap-3"><Search className="h-4 w-4 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search client, site, sector, location, status, consultant, or sector focus…" className="border-0 bg-transparent shadow-none focus-visible:ring-0" /><Button size="sm" variant={filtersOpen ? "soft" : "ghost"} onClick={() => setFiltersOpen(!filtersOpen)}><Filter className="mr-1.5 h-3.5 w-3.5" />Filters</Button></div>{filtersOpen ? <div className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4"><Select value={type} onChange={(event) => setType(event.target.value as EngagementType | "")}><option value="">All engagement types</option><option>Maturity Assessment</option><option>Discovery Workshop</option></Select><Select value={sector} onChange={(event) => setSector(event.target.value as Sector | "")}><option value="">All sectors</option>{sectors.map((item) => <option key={item}>{item}</option>)}</Select><Select value={region} onChange={(event) => setRegion(event.target.value)}><option value="">All regions</option>{regions.map((item) => <option key={item}>{item}</option>)}</Select><Select value={country} onChange={(event) => setCountry(event.target.value)}><option value="">All countries</option>{countries.map((item) => <option key={item}>{item}</option>)}</Select><Select value={status} onChange={(event) => setStatus(event.target.value as EngagementStatus | "")}><option value="">All statuses</option>{allStatuses.map((item) => <option key={item}>{item}</option>)}</Select><Select value={owner} onChange={(event) => setOwner(event.target.value)}><option value="">All consultants/facilitators</option>{owners.map((item) => <option key={item}>{item}</option>)}</Select><Input value={subSegment} onChange={(event) => setSubSegment(event.target.value)} placeholder="Sector focus / sub-segment" aria-label="Sector focus or sub-segment filter" /><Select value={commercialStage} onChange={(event) => setCommercialStage(event.target.value as CommercialStage | "")}><option value="">All commercial stages</option><option>Submitted</option><option>Transferred</option><option>Translated</option></Select><Select value={reportStatus} onChange={(event) => setReportStatus(event.target.value)}><option value="">All report statuses</option><option>Not Started</option><option>Draft</option><option>Ready</option><option>Handed Over</option></Select><div className="flex items-center gap-3 rounded-lg border px-3"><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={withTranscript} onChange={(event) => setWithTranscript(event.target.checked)} className="accent-emerald-700" />Transcript</label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={highAttention} onChange={(event) => setHighAttention(event.target.checked)} className="accent-emerald-700" />High risk/urgency</label><Button size="sm" variant="ghost" onClick={clearFilters}>Clear</Button></div></div> : null}</CardContent></Card>

      <EngagementSection id="maturity-assessments" title="Maturity Assessment engagements" count={assessments.length}>{assessments.map((item) => item.engagementType === "Maturity Assessment" ? <AssessmentCard key={item.id} item={item} onDelete={() => remove(item)} onCommercial={() => setCommercialEngagement(item)} /> : null)}</EngagementSection>
      <EngagementSection id="discovery-workshops" title="Discovery Workshop engagements" count={workshops.length}>{workshops.map((item) => item.engagementType === "Discovery Workshop" ? <WorkshopCard key={item.id} item={item} onDelete={() => remove(item)} onCommercial={() => setCommercialEngagement(item)} /> : null)}</EngagementSection>

      <section id="maturity-trends" className="scroll-mt-24 mt-7 grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-6"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" />Maturity trend</CardTitle></CardHeader><CardContent><div className="chart-box h-[260px]"><Line data={{ labels: trend.map((item) => formatDate(item.date)), datasets: [{ label: "Overall maturity", data: trend.map((item) => item.score), borderColor: "#0c5c43", backgroundColor: "rgba(52,163,118,.13)", fill: true, tension: 0.35, pointRadius: 3 }] }} options={{ ...compactChartOptions, scales: { x: { grid: { display: false } }, y: { min: 1, max: 5, ticks: { stepSize: 1 }, grid: { color: "rgba(148,163,184,.14)" } } } }} /></div></CardContent></Card>
        <Card id="category-trends" className="scroll-mt-24 xl:col-span-6"><CardHeader className="pb-2"><CardTitle>Category trend snapshot</CardTitle></CardHeader><CardContent><div className="chart-box h-[260px]"><Bar data={{ labels: categories.map((item) => item.category), datasets: [{ label: "Average maturity", data: categories.map((item) => item.score), backgroundColor: "#34a376", borderRadius: 6, maxBarThickness: 28 }] }} options={{ ...compactChartOptions, plugins: { ...compactChartOptions.plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { font: { size: 9 } } }, y: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: "rgba(148,163,184,.14)" } } } }} /></div></CardContent></Card>
      </section>

      <section id="engagement-activity" className="scroll-mt-24 mt-7 grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7"><CardHeader><CardTitle className="flex items-center gap-2"><Activity className="h-4 w-4 text-primary" />Engagement activity timeline</CardTitle></CardHeader><CardContent><div className="space-y-3">{engagements.slice(0, 8).map((item, index) => <div key={item.id} className="grid grid-cols-[24px_1fr_auto] gap-3"><div className="relative flex justify-center"><span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-primary" />{index < Math.min(7, engagements.length - 1) ? <span className="absolute top-4 h-[calc(100%+12px)] w-px bg-border" /> : null}</div><div className="pb-3"><p className="text-xs font-semibold">{item.clientName} · {item.siteName}</p><p className="mt-1 text-[0.72rem] text-muted-foreground">{item.engagementType} · {item.sector}{getEngagementSubSegment(item) ? ` · ${getEngagementSubSegment(item)}` : ""} · updated {formatDate(item.updatedAt)}</p></div><StatusBadge status={item.status} /></div>)}</div></CardContent></Card>
        <Card className="xl:col-span-5"><CardHeader><CardTitle className="flex items-center gap-2"><MessageSquareText className="h-4 w-4 text-primary" />Transcript/theme activity insights</CardTitle></CardHeader><CardContent className="space-y-2">{themes.map((theme) => <div key={theme.theme} className="rounded-lg border bg-muted/20 p-3"><div className="flex items-center justify-between"><p className="text-xs font-semibold capitalize">{theme.theme}</p><Badge variant="secondary">{theme.count} sources</Badge></div><p className="mt-1 text-[0.72rem] text-muted-foreground">{theme.clients.slice(0, 3).join(", ")} · {theme.sectors.join(", ")}</p></div>)}</CardContent></Card>
      </section>

      <section id="reports-roadmaps" className="scroll-mt-24 mt-7"><div className="mb-3"><p className="section-kicker">Outputs</p><h2 className="section-heading mt-1">Reports and roadmaps preview</h2></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{engagements.filter((item) => item.reportStatus !== "Not Started").slice(0, 8).map((item) => <Card key={item.id}><CardContent className="p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold">{item.clientName}</p><p className="mt-1 text-xs text-muted-foreground">{item.siteName}</p></div><StatusBadge status={item.reportStatus} /></div><div className="mt-4 flex gap-2"><Button size="sm" variant="outline" className="flex-1" onClick={() => navigate(item.engagementType === "Maturity Assessment" ? `#/report/${item.id}` : `#/discovery-workshop/${item.id}/report`)}><FileText className="mr-1 h-3.5 w-3.5" />Report</Button>{item.engagementType === "Maturity Assessment" ? <Button size="sm" variant="ghost" onClick={() => navigate(`#/roadmap/${item.id}`)}><Route className="h-3.5 w-3.5" /></Button> : null}</div></CardContent></Card>)}</div></section>


      <Modal open={Boolean(commercialEngagement)} onClose={() => setCommercialEngagement(undefined)} title={commercialEngagement ? `Commercial Details · ${commercialEngagement.clientName}` : "Commercial Details"} className="max-w-3xl">{commercialEngagement ? <CommercialDetailsEditor engagement={commercialEngagement} onChange={(record) => handleCommercialChange(commercialEngagement, record)} /> : null}</Modal>
    </div>
  );
}

function EngagementSection({ id, title, count, children }: { id?: string; title: string; count: number; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-24 mb-7"><div className="mb-3 flex items-center justify-between"><h2 className="section-heading">{title}</h2><Badge variant="secondary">{count}</Badge></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{children}</div>{!count ? <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No engagement cards match the current filters.</div> : null}</section>;
}

function AssessmentCard({ item, onDelete, onCommercial }: { item: Extract<Engagement, { engagementType: "Maturity Assessment" }>; onDelete: () => void; onCommercial: () => void }) {
  const commercial = getCommercialRecordForEngagement(item.id);
  const score = getOverallScore(item);
  return <Card className="border-t-2 border-t-emerald-500 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-soft"><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{item.clientName}</p><p className="mt-1 text-xs text-muted-foreground">{item.siteName}</p></div><StatusBadge status={item.status} /></div><div className="mt-3 flex flex-wrap gap-2"><Badge variant="secondary">Maturity Assessment</Badge><Badge variant="outline">{item.sector}</Badge>{getEngagementSubSegment(item) ? <Badge variant="info">{getEngagementSubSegment(item)}</Badge> : null}<Badge variant="outline">{item.region}</Badge>{item.transcriptSegmentIds.length ? <Badge variant="info"><MessageSquareText className="mr-1 h-3 w-3" />Transcript</Badge> : null}{commercial ? <Badge variant="warning"><CircleDollarSign className="mr-1 h-3 w-3" />{commercial.currentStage} · {formatAEDCompact(commercial.offerValueAED)}</Badge> : null}</div><div className="mt-4 grid grid-cols-2 gap-2 text-xs"><div className="rounded-lg bg-muted/35 p-3"><p className="text-muted-foreground">Score</p><p className="mt-1 text-lg font-semibold">{score?.toFixed(1) ?? "—"}</p></div><div className="rounded-lg bg-muted/35 p-3"><p className="text-muted-foreground">Report</p><p className="mt-1 font-semibold">{item.reportStatus}</p></div></div><div className="mt-3 flex justify-between text-[0.72rem] text-muted-foreground"><span>{item.consultantName}</span><span>{formatDate(item.workshopDate)}</span></div><div className="mt-3 grid grid-cols-[1fr_1fr_1fr_auto_auto] gap-1"><Button size="sm" variant="outline" onClick={() => navigate(`#/assessment/${item.id}`)}>Open</Button><Button size="sm" variant="ghost" onClick={() => navigate(`#/results/${item.id}`)}>Results</Button><Button size="sm" variant="ghost" onClick={() => navigate(`#/roadmap/${item.id}`)}>Roadmap</Button><Button size="icon" variant="ghost" onClick={onCommercial} aria-label="Edit commercial details"><CircleDollarSign className="h-3.5 w-3.5" /></Button><Button size="icon" variant="ghost" onClick={onDelete} aria-label="Delete assessment"><Trash2 className="h-3.5 w-3.5" /></Button></div></CardContent></Card>;
}

function WorkshopCard({ item, onDelete, onCommercial }: { item: Extract<Engagement, { engagementType: "Discovery Workshop" }>; onDelete: () => void; onCommercial: () => void }) {
  const commercial = getCommercialRecordForEngagement(item.id);
  return <Card className="border-t-2 border-t-blue-500 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-soft"><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{item.clientName}</p><p className="mt-1 text-xs text-muted-foreground">{item.siteName}</p></div><StatusBadge status={item.status} /></div><div className="mt-3 flex flex-wrap gap-2"><Badge variant="secondary">Discovery Workshop</Badge><Badge variant="outline">{item.sector}</Badge>{getEngagementSubSegment(item) ? <Badge variant="info">{getEngagementSubSegment(item)}</Badge> : null}<Badge variant="outline">{item.country}</Badge>{item.transcriptSegmentIds.length ? <Badge variant="info"><MessageSquareText className="mr-1 h-3 w-3" />Transcript</Badge> : null}{commercial ? <Badge variant="warning"><CircleDollarSign className="mr-1 h-3 w-3" />{commercial.currentStage} · {formatAEDCompact(commercial.offerValueAED)}</Badge> : null}</div><div className="mt-4 grid grid-cols-2 gap-2 text-xs"><div className="rounded-lg bg-muted/35 p-3"><p className="text-muted-foreground">Improvement areas</p><p className="mt-1 text-lg font-semibold">{item.improvementAreas.length}</p></div><div className="rounded-lg bg-muted/35 p-3"><p className="text-muted-foreground">Report</p><p className="mt-1 font-semibold">{item.reportStatus}</p></div></div><div className="mt-3 flex justify-between text-[0.72rem] text-muted-foreground"><span>{item.facilitatorName}</span><span>{formatDate(item.workshopDate)}</span></div><div className="mt-3 grid grid-cols-[1fr_1fr_auto_auto] gap-1"><Button size="sm" variant="outline" onClick={() => navigate(`#/discovery-workshop/${item.id}`)}>Open</Button><Button size="sm" variant="ghost" onClick={() => navigate(`#/discovery-workshop/${item.id}/report`)}>Report</Button><Button size="icon" variant="ghost" onClick={onCommercial} aria-label="Edit commercial details"><CircleDollarSign className="h-3.5 w-3.5" /></Button><Button size="icon" variant="ghost" onClick={onDelete} aria-label="Delete workshop"><Trash2 className="h-3.5 w-3.5" /></Button></div></CardContent></Card>;
}
