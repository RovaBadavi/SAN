import type { IndustryBenchmarkProfile, Sector } from "@/types";

const now = "2026-07-01T09:00:00.000Z";

const profile = (
  sector: Sector,
  maturity: number,
  readiness: number,
  adoption: number,
  resilience: number,
  sustainability: number,
  ai: number,
): IndustryBenchmarkProfile => ({
  sector,
  sourceStatus: "using-fallback",
  sourceName: "Lumina / World Economic Forum",
  lastUpdated: now,
  industryMaturityIndex: maturity,
  transformationReadiness: readiness,
  adoptionSignal: adoption,
  resilienceSignal: resilience,
  sustainabilitySignal: sustainability,
  aiAndDigitalSignal: ai,
  signals: [
    {
      sector,
      source: "Lumina / World Economic Forum",
      topic: "Internet Usage",
      title: "Connected operations capacity",
      summary: "Digital access and connected operating models continue to influence transformation readiness.",
      relevanceScore: 82,
      trendDirection: "Increasing",
      updatedAt: now,
    },
    {
      sector,
      source: "Lumina / World Economic Forum",
      topic: "Manufacturing Value Added",
      title: "Industrial value creation signal",
      summary: "Productivity, resilience, and value-chain modernization remain central industry priorities.",
      relevanceScore: 76,
      trendDirection: "Stable",
      updatedAt: now,
    },
    {
      sector,
      source: "Lumina / World Economic Forum",
      topic: "Access to Electricity",
      title: "Infrastructure reliability context",
      summary: "Reliable infrastructure remains a foundational condition for digital and sustainable operations.",
      relevanceScore: 71,
      trendDirection: "Increasing",
      updatedAt: now,
    },
  ],
});

export const fallbackIndustryProfiles: Record<Sector, IndustryBenchmarkProfile> = {
  MMM: profile("MMM", 3.6, 78, 74, 81, 72, 69),
  Water: profile("Water", 3.2, 70, 64, 84, 88, 58),
  CPG: profile("CPG", 3.5, 76, 79, 73, 77, 71),
  "E&C": profile("E&C", 3.3, 72, 68, 79, 75, 62),
};
