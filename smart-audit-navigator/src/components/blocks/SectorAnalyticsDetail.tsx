import * as React from "react";
import { Bar, Line, Radar } from "react-chartjs-2";
import { ArrowDownRight, ArrowUpRight, Globe2, RefreshCw, Signal, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { sectorAnalytics } from "@/data/sectorAnalytics";
import { fallbackIndustryProfiles } from "@/data/industryIntelligence";
import { compactChartOptions, radarOptions } from "@/lib/chart";
import type { IndustryBenchmarkProfile, Sector } from "@/types";
import { categories } from "@/types";
import { compareSectorToIndustry, refreshIndustrySignals } from "@/services/luminaWefIndustryService";
import SectorCustomerRadar from "./SectorCustomerRadar";
import { PageHeader } from "./shared";

const regions = ["All regions", "Middle East & Africa", "Europe", "North America", "Asia Pacific"];

export default function SectorAnalyticsDetail({ sector }: { sector: Sector }) {
  const analytics = sectorAnalytics.find((item) => item.sector === sector) ?? sectorAnalytics[0];
  const [region, setRegion] = React.useState("All regions");
  const [profile, setProfile] = React.useState<IndustryBenchmarkProfile>(fallbackIndustryProfiles[sector]);
  const [refreshing, setRefreshing] = React.useState(false);

  const refresh = React.useCallback(async () => {
    setRefreshing(true);
    const data = await refreshIndustrySignals(sector);
    setProfile(data);
    setRefreshing(false);
  }, [sector]);

  React.useEffect(() => { void refresh(); }, [refresh]);
  const comparison = compareSectorToIndustry(analytics, profile);
  const regionRows = Object.entries(analytics.regionScores).filter(([name]) => region === "All regions" || name === region);
  const countryRows = Object.entries(analytics.countryScores).sort((a, b) => b[1] - a[1]);
  const externalValues = [profile.adoptionSignal, profile.transformationReadiness, profile.resilienceSignal];
  const categoryValues = categories.map((category) => analytics.categoryScores[category] ?? null);
  const lowest = categories.map((category) => ({ category, score: analytics.categoryScores[category] ?? 5 })).sort((a, b) => a.score - b.score)[0];

  return (
    <div className="page-shell">
      <PageHeader kicker="Sector intelligence" title={`${sector} Sector Analytics Detail`} description="Portfolio maturity, customer position, regional patterns, and contextual Lumina / World Economic Forum industry intelligence." back={{ label: "Back to Dashboard", route: "#/dashboard" }} actions={<div className="w-52"><Select value={region} onChange={(event) => setRegion(event.target.value)}>{regions.map((item) => <option key={item}>{item}</option>)}</Select></div>} />

      <section className="grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-4"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="section-kicker">Portfolio position</p><h2 className="mt-1 text-lg font-semibold">Internal vs industry context</h2></div><Badge variant={comparison.attention === "High" ? "danger" : comparison.attention === "Medium" ? "warning" : "success"}>{comparison.attention} attention</Badge></div><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-lg bg-muted/35 p-3"><p className="text-xs text-muted-foreground">Internal maturity</p><p className="mt-1 text-2xl font-semibold">{comparison.internalMaturity.toFixed(1)}</p></div><div className="rounded-lg bg-muted/35 p-3"><p className="text-xs text-muted-foreground">Industry index</p><p className="mt-1 text-2xl font-semibold">{comparison.industryIntelligenceIndex.toFixed(1)}</p></div></div><div className="mt-4 flex items-center justify-between rounded-lg border p-3"><div><p className="text-xs text-muted-foreground">Gap</p><p className="mt-1 text-lg font-semibold">{comparison.gap > 0 ? "+" : ""}{comparison.gap.toFixed(1)}</p></div><div className="flex items-center gap-2 text-sm font-semibold">{comparison.trend >= 0 ? <ArrowUpRight className="h-4 w-4 text-emerald-600" /> : <ArrowDownRight className="h-4 w-4 text-red-600" />}{comparison.trend >= 0 ? "+" : ""}{comparison.trend.toFixed(1)} trend</div></div><p className="mt-3 text-[0.72rem] leading-5 text-muted-foreground">External intelligence enriches analysis and does not affect assessment scoring.</p></CardContent></Card>
        <Card className="xl:col-span-8"><CardHeader className="pb-3"><div className="flex items-center justify-between gap-3"><div><CardTitle className="flex items-center gap-2"><Signal className="h-4 w-4 text-primary" />Live External Signals / Industry Intelligence</CardTitle><p className="mt-1 text-xs text-muted-foreground">Lumina / World Economic Forum · cached locally for up to 24 hours</p></div><Button size="sm" variant="outline" onClick={() => void refresh()} disabled={refreshing}><RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />Refresh</Button></div></CardHeader><CardContent><div className="grid gap-3 sm:grid-cols-3">{profile.signals.map((signal) => <div key={signal.topic} className="rounded-lg border bg-muted/20 p-3"><div className="flex items-start justify-between gap-2"><Badge variant="secondary">{signal.topic}</Badge><Badge variant="outline">{signal.trendDirection}</Badge></div><h3 className="mt-3 text-sm font-semibold">{signal.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{signal.summary}</p><div className="mt-3 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${signal.relevanceScore}%` }} /></div></div>)}</div></CardContent></Card>
      </section>

      <section id="region-comparison" className="scroll-mt-24 mt-4 grid gap-4 xl:grid-cols-12">
        <Card id="insight-summary" className="scroll-mt-24 xl:col-span-5"><CardHeader className="pb-2"><CardTitle>External indicator chart</CardTitle></CardHeader><CardContent><div className="chart-box h-[270px]"><Bar data={{ labels: ["Internet Usage", "Manufacturing Value Added", "Access to Electricity"], datasets: [{ label: "Context index", data: externalValues, backgroundColor: ["#34a376", "#6486a5", "#d59a2f"], borderRadius: 7, maxBarThickness: 42 }] }} options={{ ...compactChartOptions, plugins: { ...compactChartOptions.plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { font: { size: 9 } } }, y: { min: 0, max: 100, ticks: { callback: (value: string | number) => `${value}` }, grid: { color: "rgba(148,163,184,.14)" } } } }} /></div></CardContent></Card>
        <Card className="xl:col-span-7"><CardHeader className="pb-2"><CardTitle>Sector maturity trend</CardTitle></CardHeader><CardContent><div className="chart-box h-[270px]"><Line data={{ labels: ["Q3 2025", "Q4 2025", "Q1 2026", "Q2 2026", "Current"], datasets: [{ label: `${sector} internal maturity`, data: analytics.trend, borderColor: "#0c5c43", backgroundColor: "rgba(52,163,118,.13)", fill: true, tension: 0.35, pointRadius: 3 }, { label: "Industry intelligence index", data: analytics.trend.map(() => profile.industryMaturityIndex), borderColor: "#6486a5", borderDash: [5, 5], pointRadius: 0 }] }} options={{ ...compactChartOptions, scales: { x: { grid: { display: false } }, y: { min: 1, max: 5, ticks: { stepSize: 1 }, grid: { color: "rgba(148,163,184,.14)" } } } }} /></div></CardContent></Card>
      </section>

      <section id="country-comparison" className="scroll-mt-24 mt-4 grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-5"><CardHeader><CardTitle>Region maturity comparison</CardTitle></CardHeader><CardContent><div className="space-y-3">{regionRows.map(([name, score]) => <div key={name}><div className="mb-1 flex items-center justify-between text-xs"><span>{name}</span><span className="font-semibold">{score.toFixed(1)}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(score / 5) * 100}%` }} /></div></div>)}</div></CardContent></Card>
        <Card className="xl:col-span-7"><CardHeader><CardTitle>Country maturity comparison</CardTitle></CardHeader><CardContent><div className="grid gap-2 sm:grid-cols-2">{countryRows.map(([name, score]) => <div key={name} className="flex items-center justify-between rounded-lg border bg-muted/20 p-3"><div><p className="text-xs font-semibold">{name}</p><p className="mt-1 text-[0.7rem] text-muted-foreground">Contextual portfolio maturity</p></div><Badge variant={score >= 3.6 ? "success" : score >= 2.1 ? "warning" : "danger"}>{score.toFixed(1)}</Badge></div>)}</div></CardContent></Card>
      </section>

      <section id="category-analytics" className="scroll-mt-24 mt-4 grid gap-4 xl:grid-cols-2">
        <Card><CardHeader className="pb-2"><CardTitle>Category maturity chart</CardTitle></CardHeader><CardContent><div className="chart-box h-[310px]"><Bar data={{ labels: categories, datasets: [{ label: "Category maturity", data: categoryValues, backgroundColor: categoryValues.map((value) => (value ?? 0) <= 2 ? "#c2524d" : (value ?? 0) <= 3.5 ? "#d59a2f" : "#0c5c43"), borderRadius: 6, maxBarThickness: 30 }] }} options={{ ...compactChartOptions, indexAxis: "y", plugins: { ...compactChartOptions.plugins, legend: { display: false } }, scales: { x: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: "rgba(148,163,184,.14)" } }, y: { grid: { display: false }, ticks: { font: { size: 9 } } } } }} /></div></CardContent></Card>
        <Card id="sector-radar" className="scroll-mt-24"><CardHeader className="pb-2"><CardTitle>Sector Category Radar</CardTitle></CardHeader><CardContent><div className="h-[310px]"><Radar data={{ labels: categories, datasets: [{ label: `${sector} maturity`, data: categoryValues, borderColor: "#0c5c43", backgroundColor: "rgba(52,163,118,.15)", pointRadius: 3 }, { label: "Industry context", data: categories.map((category) => category === "AI Technologies" ? profile.aiAndDigitalSignal / 20 : category === "WEF Assessment" ? profile.transformationReadiness / 20 : profile.industryMaturityIndex), borderColor: "#6486a5", backgroundColor: "rgba(100,134,165,.08)", borderDash: [4, 4], pointRadius: 1 }] }} options={radarOptions} /></div></CardContent></Card>
      </section>

      <section id="customer-radar" className="scroll-mt-24 mt-4"><SectorCustomerRadar sector={sector} baseline={analytics.categoryScores} /></section>

      <Card className="mt-4"><CardContent className="grid gap-4 p-5 lg:grid-cols-[auto_1fr]"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary"><Sparkles className="h-5 w-5" /></span><div><p className="section-kicker">Insight Summary</p><h2 className="mt-1 text-base font-semibold">Management attention for {sector}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{sector} internal maturity is {comparison.gap < 0 ? `${Math.abs(comparison.gap).toFixed(1)} points below` : `${comparison.gap.toFixed(1)} points above`} the contextual industry intelligence index. The lowest category signal is {lowest.category} at {lowest.score.toFixed(1)}. Prioritize accepted customer findings that improve this capability while preserving the positive {comparison.trend >= 0 ? "upward" : "stable"} portfolio trend. Industry signals remain contextual and are not used in assessment scoring.</p><div className="mt-3 flex flex-wrap gap-2"><Badge variant="outline"><Globe2 className="mr-1 h-3 w-3" />Lumina / World Economic Forum</Badge><Badge variant="secondary">Source status: {profile.sourceStatus}</Badge></div></div></CardContent></Card>
    </div>
  );
}
