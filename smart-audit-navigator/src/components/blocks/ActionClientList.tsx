import * as React from "react";
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Filter, MapPin, Search, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { navigate } from "@/lib/navigation";
import { cn, formatDate } from "@/lib/utils";
import { getActionClientList, getActionDefinition } from "@/services/actionService";
import { getEngagementRoute } from "@/services/engagementService";
import { getCategoryScore, getMaturityLevel, getOverallScore } from "@/services/scoringService";
import type { ActionId, Engagement, Sector } from "@/types";
import { sectors } from "@/types";
import { EmptyState, PageHeader, PriorityBadge, StatusBadge } from "./shared";

const nextRoute = (label: string) => label === "Start Assessment"
  ? "#/new-assessment"
  : label === "Start Discovery Workshop"
    ? "#/discovery-workshop/new"
    : "#/engagements";

function lowestCategory(engagement: Engagement) {
  if (engagement.engagementType !== "Maturity Assessment") return undefined;
  return engagement.categories
    .map((category) => ({ name: category.name, score: getCategoryScore(category) }))
    .filter((item): item is { name: typeof engagement.categories[number]["name"]; score: number } => item.score !== null)
    .sort((a, b) => a.score - b.score)[0];
}

export default function ActionClientList({ actionId }: { actionId: string }) {
  const definition = getActionDefinition(actionId);
  const allMatches = React.useMemo(() => definition ? getActionClientList(definition.id) : [], [definition?.id]);
  const [query, setQuery] = React.useState("");
  const [sector, setSector] = React.useState<"All" | Sector>("All");
  const [region, setRegion] = React.useState("All");
  const [status, setStatus] = React.useState("All");

  if (!definition) {
    return (
      <div className="page-shell">
        <EmptyState
          title="Action view not found"
          description="This action category is not available in the current workspace."
          actions={<Button onClick={() => navigate("#/dashboard")}>Back to Dashboard</Button>}
        />
      </div>
    );
  }

  const regions = Array.from(new Set(allMatches.map((item) => item.engagement.region))).sort();
  const statuses = Array.from(new Set(allMatches.map((item) => item.engagement.status))).sort();
  const normalizedQuery = query.trim().toLowerCase();
  const matches = allMatches.filter(({ engagement, reason, keyGap }) => {
    const focus = getEngagementSubSegment(engagement) ?? "";
    const searchable = [engagement.clientName, engagement.siteName, engagement.country, engagement.region, engagement.sector, focus, engagement.status, reason, keyGap ?? ""].join(" ").toLowerCase();
    return (!normalizedQuery || searchable.includes(normalizedQuery))
      && (sector === "All" || engagement.sector === sector)
      && (region === "All" || engagement.region === region)
      && (status === "All" || engagement.status === status);
  });

  return (
    <div className="page-shell">
      <PageHeader
        kicker={`${definition.role} action`}
        title={definition.title}
        description={definition.description}
        back={{ label: "Back to Dashboard", route: "#/dashboard" }}
        actions={<Badge variant="secondary">{allMatches.length} matching engagement{allMatches.length === 1 ? "" : "s"}</Badge>}
      />

      <Card className="overflow-hidden border-t-2 border-t-primary/70 bg-gradient-to-r from-card via-card to-emerald-50/45 dark:to-emerald-950/15">
        <CardContent className="p-4">
          <div className="grid gap-3 lg:grid-cols-[minmax(240px,1fr)_180px_210px_180px]">
            <label className="relative block">
              <span className="sr-only">Search within action results</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Search clients, sites, gaps, or reasons" />
            </label>
            <div><label className="sr-only" htmlFor="action-sector">Sector filter</label><Select id="action-sector" value={sector} onChange={(event) => setSector(event.target.value as "All" | Sector)}><option value="All">All sectors</option>{sectors.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
            <div><label className="sr-only" htmlFor="action-region">Region filter</label><Select id="action-region" value={region} onChange={(event) => setRegion(event.target.value)}><option value="All">All regions</option>{regions.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
            <div><label className="sr-only" htmlFor="action-status">Status filter</label><Select id="action-status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="All">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Filter className="h-3.5 w-3.5" />Results explain exactly why each engagement matches this action.</div>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {matches.map(({ engagement, reason, priority, matchLabel, keyGap }) => {
          const focus = getEngagementSubSegment(engagement);
          const score = engagement.engagementType === "Maturity Assessment" ? getOverallScore(engagement) : null;
          const low = lowestCategory(engagement);
          const owner = engagement.engagementType === "Maturity Assessment" ? engagement.consultantName : engagement.facilitatorName;
          const border = priority === "High" ? "border-t-rose-500" : priority === "Medium" ? "border-t-amber-500" : "border-t-emerald-500";

          return (
            <Card key={engagement.id} className={cn("overflow-hidden border-t-2 transition hover:-translate-y-0.5 hover:shadow-soft", border)}>
              <div className="bg-gradient-to-r from-slate-50/90 via-card to-blue-50/55 px-4 py-3 dark:from-slate-900/75 dark:to-blue-950/20">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{engagement.clientName}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{engagement.siteName}</p>
                  </div>
                  <StatusBadge status={engagement.status} />
                </div>
              </div>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap gap-1.5"><Badge variant="secondary">{engagement.sector}</Badge>{focus ? <Badge variant="info">{focus}</Badge> : null}<Badge variant="outline">{engagement.engagementType}</Badge><PriorityBadge priority={priority} /></div>

                <div className="rounded-lg border border-blue-200/70 bg-blue-50/65 p-3 text-xs text-blue-900 dark:border-blue-900/70 dark:bg-blue-950/30 dark:text-blue-200">
                  <div className="flex items-start gap-2"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" /><div><p className="font-semibold">Matches: {matchLabel}</p><p className="mt-1 leading-5">{reason}</p></div></div>
                </div>

                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div><dt className="text-muted-foreground">Location</dt><dd className="mt-0.5 flex items-center gap-1 font-medium"><MapPin className="h-3 w-3" />{engagement.region} · {engagement.country}</dd></div>
                  <div><dt className="text-muted-foreground">Latest date</dt><dd className="mt-0.5 flex items-center gap-1 font-medium"><CalendarDays className="h-3 w-3" />{formatDate(engagement.workshopDate)}</dd></div>
                  <div><dt className="text-muted-foreground">Consultant / facilitator</dt><dd className="mt-0.5 font-medium">{owner}</dd></div>
                  <div><dt className="text-muted-foreground">Assessment position</dt><dd className="mt-0.5 font-medium">{score !== null ? `${score.toFixed(1)} / 5 · ${getMaturityLevel(score)}` : "Discovery capture"}</dd></div>
                </dl>

                <div className="rounded-lg bg-muted/45 p-3 text-xs"><p className="font-semibold">Key gap / lowest category</p><p className="mt-1 leading-5 text-muted-foreground">{keyGap ?? low?.name ?? (engagement.engagementType === "Discovery Workshop" ? engagement.improvementAreas[0]?.title : undefined) ?? "No specific gap is recorded yet."}</p></div>

                <Button className="w-full" onClick={() => navigate(getEngagementRoute(engagement))}>
                  <Building2 className="mr-2 h-4 w-4" />Open engagement<ArrowRight className="ml-auto h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!matches.length ? (
        <div className="mt-4">
          <EmptyState
            title={allMatches.length ? "No results match the current filters" : `No clients currently match “${definition.title}”`}
            description={allMatches.length ? "Adjust the search, sector, region, or status filters to see the matching engagement cards." : definition.emptyStateMessage}
            actions={<><Button onClick={() => navigate(nextRoute(definition.nextCta))}>{definition.nextCta}</Button><Button variant="outline" onClick={() => navigate("#/engagements")}>Open Engagements</Button></>}
            icon={<Search className="h-5 w-5" />}
          />
        </div>
      ) : null}

      <div className="mt-5 flex justify-start"><Button variant="ghost" onClick={() => navigate("#/dashboard")}><ArrowLeft className="mr-2 h-4 w-4" />Back to Dashboard</Button></div>
    </div>
  );
}
