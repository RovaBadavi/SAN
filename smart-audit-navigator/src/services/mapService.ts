import type { Engagement, MapLocation } from "@/types";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";
import { getEngagements } from "./engagementService";
import { getOverallScore } from "./scoringService";

const coordinates: Record<string, [number, number]> = {
  "United Arab Emirates": [24.4539, 54.3773],
  France: [46.2276, 2.2137],
  Thailand: [15.87, 100.9925],
  Canada: [56.1304, -106.3468],
  Germany: [51.1657, 10.4515],
  USA: [37.0902, -95.7129],
  Singapore: [1.3521, 103.8198],
  Australia: [-25.2744, 133.7751],
  Netherlands: [52.1326, 5.2913],
  Spain: [40.4637, -3.7492],
  Mexico: [23.6345, -102.5528],
  Japan: [36.2048, 138.2529],
  "Saudi Arabia": [23.8859, 45.0792],
};

const riskFrom = (items: Engagement[]) => {
  if (items.some((item) => item.status === "High Risk")) {
    return "High-risk engagement requires attention";
  }

  for (const item of items) {
    if (item.engagementType === "Maturity Assessment") {
      const acceptedGap = item.gaps?.find((gap) => gap.state === "Accepted");
      if (acceptedGap) return acceptedGap.title;
    } else {
      const improvementArea = item.improvementAreas[0];
      if (improvementArea) return improvementArea.title;
    }
  }

  return undefined;
};

export function getMapLocations(): MapLocation[] {
  const groups = new Map<string, Engagement[]>();
  getEngagements().forEach((engagement) => {
    const key = `${engagement.country}-${engagement.sector}`;
    groups.set(key, [...(groups.get(key) ?? []), engagement]);
  });

  return [...groups.entries()].map(([id, items]) => {
    const [latitude, longitude] = coordinates[items[0].country] ?? [20, 0];
    const assessments = items.filter((item) => item.engagementType === "Maturity Assessment");
    const workshops = items.filter((item) => item.engagementType === "Discovery Workshop");
    const scores = assessments
      .map((item) => (item.engagementType === "Maturity Assessment" ? getOverallScore(item) : null))
      .filter((score): score is number => score !== null);
    const latest = [...items].sort((a, b) => new Date(b.workshopDate).getTime() - new Date(a.workshopDate).getTime())[0];
    const status = items.some((item) => item.status === "High Risk") ? "High Risk" : latest.status;
    return {
      id,
      country: items[0].country,
      region: items[0].region,
      latitude,
      longitude,
      sector: items[0].sector,
      subSegments: Array.from(new Set(items.map(getEngagementSubSegment).filter((value): value is string => Boolean(value)))),
      assessmentCount: assessments.length,
      workshopCount: workshops.length,
      engagementCount: items.length,
      averageScore: scores.length ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)) : undefined,
      latestDate: latest.workshopDate,
      status,
      mainRisk: riskFrom(items),
    };
  });
}
