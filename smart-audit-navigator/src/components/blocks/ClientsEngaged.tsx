import * as React from "react";
import { Building2, Compass, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { navigate } from "@/lib/navigation";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { formatDate } from "@/lib/utils";
import type { Engagement, Sector } from "@/types";
import { sectors } from "@/types";
import { getEngagements } from "@/services/engagementService";
import { EmptyState, PageHeader, StatusBadge } from "./shared";

export default function ClientsEngaged() {
  const engagements = getEngagements();
  const [query, setQuery] = React.useState("");
  const [sector, setSector] = React.useState<Sector | "">("");
  const [region, setRegion] = React.useState("");
  const [status, setStatus] = React.useState("");
  const regions = [...new Set(engagements.map((item) => item.region))].sort();
  const statuses = [...new Set(engagements.map((item) => item.status))].sort();

  const groups = React.useMemo(() => {
    const map = new Map<string, Engagement[]>();
    engagements.forEach((item) => map.set(item.clientName, [...(map.get(item.clientName) ?? []), item]));
    return [...map.entries()].map(([clientName, items]) => {
      const sorted = [...items].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      return { clientName, items: sorted, latest: sorted[0] };
    }).sort((a, b) => new Date(b.latest.updatedAt).getTime() - new Date(a.latest.updatedAt).getTime());
  }, [engagements]);

  const filtered = groups.filter((group) => {
    const all = group.items;
    const searchable = `${group.clientName} ${all.map((item) => `${item.siteName} ${item.country} ${item.region} ${item.sector} ${getEngagementSubSegment(item) ?? ""}`).join(" ")}`.toLowerCase();
    return (!query || searchable.includes(query.toLowerCase()))
      && (!sector || all.some((item) => item.sector === sector))
      && (!region || all.some((item) => item.region === region))
      && (!status || all.some((item) => item.status === status));
  });

  return (
    <div className="page-shell">
      <PageHeader kicker="Portfolio relationships" title="Clients Engaged" description="Clients with at least one saved assessment, discovery workshop, open or completed engagement, submitted offer, or translated opportunity." back={{ label: "Dashboard", route: "#/dashboard" }} />
      <Card className="mb-4"><CardContent className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-[1fr_180px_220px_180px]"><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search client, site, or sector focus…" className="pl-9" /></div><Select value={sector} onChange={(event) => setSector(event.target.value as Sector | "")}><option value="">All sectors</option>{sectors.map((item) => <option key={item}>{item}</option>)}</Select><Select value={region} onChange={(event) => setRegion(event.target.value)}><option value="">All regions</option>{regions.map((item) => <option key={item}>{item}</option>)}</Select><Select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((item) => <option key={item}>{item}</option>)}</Select></CardContent></Card>

      {filtered.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{filtered.map((group) => {
        const latest = group.latest;
        const owner = latest.engagementType === "Maturity Assessment" ? latest.consultantName : latest.facilitatorName;
        return <Card key={group.clientName} className="border-t-2 border-t-teal-500 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-soft"><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary"><Building2 className="h-5 w-5" /></span><div><h2 className="text-sm font-semibold">{group.clientName}</h2><p className="mt-1 text-xs text-muted-foreground">{latest.country} · {latest.region}</p></div></div><Badge variant="secondary">{group.items.length} engagement{group.items.length === 1 ? "" : "s"}</Badge></div><div className="mt-4 rounded-lg border bg-muted/20 p-3"><div className="flex items-start justify-between gap-2"><div><p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Latest engagement</p><p className="mt-1 text-xs font-semibold">{latest.siteName}</p><p className="mt-1 text-[0.72rem] text-muted-foreground">{latest.engagementType} · {latest.sector}{getEngagementSubSegment(latest) ? ` · ${getEngagementSubSegment(latest)}` : ""}</p></div><StatusBadge status={latest.status} /></div><div className="mt-3 flex justify-between text-[0.72rem] text-muted-foreground"><span>{owner}</span><span>{formatDate(latest.workshopDate)}</span></div></div><div className="mt-3 flex flex-wrap gap-2">{[...new Set(group.items.map((item) => item.sector))].map((item) => <Badge key={item} variant="outline">{item}</Badge>)}{[...new Set(group.items.map((item) => getEngagementSubSegment(item)).filter((item): item is string => Boolean(item)))].slice(0, 3).map((item) => <Badge key={item} variant="info">{item}</Badge>)}</div><div className="mt-4 grid grid-cols-2 gap-2"><Button size="sm" variant="outline" onClick={() => navigate(latest.engagementType === "Maturity Assessment" ? `#/assessment/${latest.id}` : `#/discovery-workshop/${latest.id}`)}>Open latest</Button><Button size="sm" variant="ghost" onClick={() => navigate(`#/engagements?client=${encodeURIComponent(group.clientName)}`)}>View all engagements</Button></div></CardContent></Card>;
      })}</div> : <EmptyState icon={<Compass className="h-5 w-5" />} title="No engaged clients match the filters" description="Start a new maturity assessment or discovery workshop to add a locally saved client engagement." actions={<><Button onClick={() => navigate("#/new-assessment")}>Start New Assessment</Button><Button variant="outline" onClick={() => navigate("#/discovery-workshop/new")}>Start Discovery Workshop</Button></>} />}
    </div>
  );
}
