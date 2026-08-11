import { Compass, FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { navigate } from "@/lib/navigation";
import { formatDate } from "@/lib/utils";
import { getDiscoveryWorkshops } from "@/services/discoveryWorkshopService";
import { PageHeader, StatusBadge } from "./shared";
import * as React from "react";

export default function DiscoveryWorkshop() {
  const workshops = getDiscoveryWorkshops();
  const [query, setQuery] = React.useState("");
  const filtered = workshops.filter((item) => `${item.clientName} ${item.siteName} ${item.sector} ${item.region} ${item.country} ${item.purpose}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="page-shell">
      <PageHeader kicker="Engagement workflow" title="Discovery Workshop" description="Capture early client context, agenda notes, priorities, brainstorming themes, transcripts, gaps, and exploratory next steps without forcing maturity scoring." actions={<Button onClick={() => navigate("#/discovery-workshop/new")}><Plus className="mr-2 h-4 w-4" />Start Discovery Workshop</Button>} />
      <Card className="mb-4"><CardContent className="flex items-center gap-3 p-3"><Search className="h-4 w-4 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search workshops by client, site, sector, purpose, or location…" className="border-0 bg-transparent shadow-none focus-visible:ring-0" /></CardContent></Card>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => <Card key={item.id} className="transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-soft"><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary"><Compass className="h-4 w-4" /></span><div><h2 className="text-sm font-semibold">{item.clientName}</h2><p className="mt-1 text-xs text-muted-foreground">{item.siteName}</p></div></div><StatusBadge status={item.status} /></div><div className="mt-4 flex flex-wrap gap-2"><Badge variant="secondary">{item.sector}</Badge><Badge variant="outline">{item.region}</Badge><Badge variant="outline">{item.improvementAreas.length} improvement areas</Badge></div><p className="mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground">{item.purpose}</p><div className="mt-4 flex items-center justify-between border-t pt-3 text-[0.72rem] text-muted-foreground"><span>{item.facilitatorName}</span><span>{formatDate(item.workshopDate)}</span></div><div className="mt-3 grid grid-cols-2 gap-2"><Button size="sm" variant="outline" onClick={() => navigate(`#/discovery-workshop/${item.id}`)}>Open</Button><Button size="sm" variant="ghost" onClick={() => navigate(`#/discovery-workshop/${item.id}/report`)}><FileText className="mr-1.5 h-3.5 w-3.5" />Report</Button></div></CardContent></Card>)}
      </div>
      {!filtered.length ? <div className="mt-4 rounded-xl border border-dashed p-8 text-center"><Compass className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-3 font-semibold">No matching discovery workshops</h2><p className="mt-1 text-sm text-muted-foreground">Start a workshop or adjust the search.</p><Button className="mt-4" onClick={() => navigate("#/discovery-workshop/new")}>Start Discovery Workshop</Button></div> : null}
    </div>
  );
}
