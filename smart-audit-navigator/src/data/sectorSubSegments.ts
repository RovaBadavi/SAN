import type { Engagement, Sector } from "@/types";

export const sectorSubSegments: Record<Sector, string[]> = {
  MMM: [
    "Mining Operations",
    "Metals Processing",
    "Minerals Processing",
    "Asset-Intensive Production",
    "Processing Plants",
    "Materials Supply Chain",
    "Reliability and Maintenance",
    "Safety and Sustainability",
  ],
  Water: [
    "Water Treatment",
    "Wastewater Treatment",
    "Desalination",
    "Distribution Networks",
    "Pumping Stations",
    "Utility Operations",
    "Industrial Water",
    "Water Quality and Compliance",
  ],
  CPG: [
    "Food & Beverage",
    "Packaging",
    "Personal Care",
    "Household Products",
    "Beverages",
    "Processed Foods",
    "Cold Chain",
    "Consumer Supply Chain",
  ],
  "E&C": [
    "Engineering Design",
    "EPC Project Delivery",
    "Construction Site Operations",
    "Project Controls",
    "Energy Infrastructure",
    "Building Systems",
    "Commissioning and Handover",
    "Field Services",
  ],
};

const aliases: Record<string, string> = {
  "f&b": "Food & Beverage",
  "food and beverage": "Food & Beverage",
  "food & beverage": "Food & Beverage",
  "personal care": "Personal Care",
  "household products": "Household Products",
};

export function normalizeSectorFocus(sector: Sector, value?: string) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (sector === "CPG" && trimmed.toLowerCase() === "cpg") return undefined;
  const canonical = aliases[trimmed.toLowerCase()] ?? trimmed;
  const match = sectorSubSegments[sector].find((item) => item.toLowerCase() === canonical.toLowerCase());
  return match ?? canonical;
}

export function getSectorFocusOptions(sector: Sector) {
  return sectorSubSegments[sector];
}

export function getEngagementSubSegment(engagement: Engagement) {
  if (engagement.sectorFocus) return normalizeSectorFocus(engagement.sector, engagement.sectorFocus);
  if (engagement.engagementType === "Maturity Assessment") {
    return normalizeSectorFocus(engagement.sector, engagement.cpgSubSegment ?? engagement.cpgSegment);
  }
  return undefined;
}
