import { ArrowDownRight, ArrowUpRight, Minus, Radar } from "lucide-react";
import { sectorAnalytics } from "@/data/sectorAnalytics";
import { fallbackIndustryProfiles } from "@/data/industryIntelligence";
import { compareSectorToIndustry } from "@/services/luminaWefIndustryService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { navigate } from "@/lib/navigation";

export default function SectorIndustryComparison() {
  const comparisons = sectorAnalytics.map((record) => compareSectorToIndustry(record, fallbackIndustryProfiles[record.sector]));
  return (
    <section className="space-y-3">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="section-kicker">Portfolio intelligence</p>
          <h2 className="section-heading mt-1">Sector vs Industry Analytics</h2>
          <p className="muted-copy mt-1">Internal maturity is shown alongside Lumina / World Economic Forum context. External intelligence does not affect assessment scoring.</p>
        </div>
        <Badge variant="outline"><Radar className="mr-1.5 h-3.5 w-3.5" /> Lumina / World Economic Forum</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {comparisons.map((item) => {
          const TrendIcon = item.trend > 0 ? ArrowUpRight : item.trend < 0 ? ArrowDownRight : Minus;
          return (
            <Card key={item.sector} className="group overflow-hidden transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-soft">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle>{item.sector}</CardTitle>
                  <Badge variant={item.attention === "High" ? "danger" : item.attention === "Medium" ? "warning" : "success"}>{item.attention} attention</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-end justify-between gap-3">
                    <div><p className="text-[0.72rem] uppercase tracking-wide text-muted-foreground">Internal maturity</p><p className="mt-0.5 text-xl font-semibold">{item.internalMaturity.toFixed(1)}<span className="text-xs font-normal text-muted-foreground"> / 5</span></p></div>
                    <div className="text-right"><p className="text-[0.72rem] uppercase tracking-wide text-muted-foreground">Industry index</p><p className="mt-0.5 text-lg font-semibold">{item.industryIntelligenceIndex.toFixed(1)}</p></div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(item.internalMaturity / 5) * 100}%` }} /></div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Gap {item.gap > 0 ? "+" : ""}{item.gap.toFixed(1)}</span>
                    <span className="inline-flex items-center gap-1 text-muted-foreground"><TrendIcon className="h-3.5 w-3.5" /> {item.trend >= 0 ? "+" : ""}{item.trend.toFixed(1)} trend</span>
                  </div>
                  <Button variant="ghost" size="sm" className="w-full justify-between" onClick={() => navigate(`#/analytics/${encodeURIComponent(item.sector)}`)}>View details <ArrowUpRight className="h-3.5 w-3.5" /></Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
