import * as React from "react";
import { Radar } from "react-chartjs-2";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import type { Assessment, CategoryName, Sector } from "@/types";
import { categories } from "@/types";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { getAssessments } from "@/services/assessmentService";
import { getCategoryScore, getOverallScore } from "@/services/scoringService";
import { radarOptions } from "@/lib/chart";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "./shared";

const colors = ["#0c5c43", "#6486a5", "#d59a2f", "#8b67a8", "#c2524d"];

function categoryValue(assessment: Assessment, category: CategoryName) {
  const value = assessment.categories.find((item) => item.name === category);
  return value ? getCategoryScore(value) : null;
}

export default function SectorCustomerRadar({ sector, baseline }: { sector: Sector; baseline: Partial<Record<CategoryName, number>> }) {
  const sectorAssessments = getAssessments().filter((item) => item.sector === sector).sort((a, b) => new Date(b.workshopDate).getTime() - new Date(a.workshopDate).getTime());
  const [filter, setFilter] = React.useState("recent");
  const [customer, setCustomer] = React.useState("");

  const visible = sectorAssessments
    .filter((item) => filter !== "completed" || item.status === "Completed")
    .filter((item) => filter !== "progress" || item.status === "In Progress" || item.status === "Draft")
    .filter((item) => filter !== "risk" || item.status === "High Risk")
    .filter((item) => !customer || `${item.clientName} · ${item.siteName}` === customer)
    .slice(0, customer ? 1 : 5);

  const datasets = [
    {
      label: `${sector} sector average`,
      data: categories.map((category) => baseline[category] ?? null),
      borderColor: "#0c5c43",
      backgroundColor: "rgba(12,92,67,.09)",
      pointRadius: 2,
      borderWidth: 2,
      spanGaps: true,
    },
    ...visible.map((assessment, index) => ({
      label: `${assessment.clientName} · ${assessment.siteName}`,
      data: categories.map((category) => categoryValue(assessment, category)),
      borderColor: colors[index % colors.length],
      backgroundColor: `${colors[index % colors.length]}14`,
      pointRadius: 2,
      borderWidth: 1.5,
      spanGaps: true,
    })),
  ];

  return (
    <Card>
      <CardHeader className="pb-3"><div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center"><div><CardTitle>Customer Position Radar</CardTitle><p className="mt-1 text-xs text-muted-foreground">Saved scored assessments against the sector category average. Missing categories remain unplotted.</p></div><div className="grid gap-2 sm:grid-cols-2"><Select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="recent">All recent customers</option><option value="completed">Completed only</option><option value="progress">In progress only</option><option value="risk">High-risk only</option></Select><Select value={customer} onChange={(event) => setCustomer(event.target.value)}><option value="">Up to five most recent</option>{sectorAssessments.map((item) => <option key={item.id}>{item.clientName} · {item.siteName}</option>)}</Select></div></div></CardHeader>
      <CardContent>
        {visible.length ? <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]"><div className="h-[360px]"><Radar data={{ labels: categories, datasets }} options={radarOptions} /></div><div className="space-y-2">{visible.map((assessment) => {
          const values = categories.map((category) => ({ category, score: categoryValue(assessment, category) })).filter((item): item is { category: CategoryName; score: number } => item.score !== null);
          const lowest = [...values].sort((a, b) => a.score - b.score)[0];
          const highest = [...values].sort((a, b) => b.score - a.score)[0];
          return <div key={assessment.id} className="rounded-lg border bg-muted/20 p-3"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold">{assessment.clientName} · {assessment.siteName}</p><p className="mt-1 text-[0.7rem] text-muted-foreground">{formatDate(assessment.workshopDate)}</p>{getEngagementSubSegment(assessment) ? <Badge variant="info" className="mt-2">{getEngagementSubSegment(assessment)}</Badge> : null}</div><StatusBadge status={assessment.status} /></div><div className="mt-3 grid grid-cols-3 gap-2 text-[0.7rem]"><div className="rounded-md bg-card p-2"><p className="text-muted-foreground">Overall</p><p className="mt-1 font-semibold">{getOverallScore(assessment)?.toFixed(1) ?? "—"}</p></div><div className="rounded-md bg-card p-2"><p className="text-muted-foreground">Lowest</p><p className="mt-1 truncate font-semibold" title={lowest?.category}>{lowest ? `${lowest.category} ${lowest.score.toFixed(1)}` : "—"}</p></div><div className="rounded-md bg-card p-2"><p className="text-muted-foreground">Highest</p><p className="mt-1 truncate font-semibold" title={highest?.category}>{highest ? `${highest.category} ${highest.score.toFixed(1)}` : "—"}</p></div></div></div>;
        })}</div></div> : <div className="rounded-lg border border-dashed p-8 text-center"><p className="font-semibold">No matching scored customer assessments</p><p className="mt-1 text-sm text-muted-foreground">Discovery Workshops are excluded because they do not carry maturity scores.</p></div>}
      </CardContent>
    </Card>
  );
}
