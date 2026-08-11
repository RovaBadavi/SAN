import type { SectorAnalyticsRecord } from "@/types";

export const sectorAnalytics: SectorAnalyticsRecord[] = [
  {
    sector: "MMM",
    internalMaturity: 3.4,
    trend: [2.7, 2.9, 3.0, 3.2, 3.4],
    regionScores: { "Middle East & Africa": 3.3, Europe: 3.6, "North America": 3.5, "Asia Pacific": 3.1 },
    countryScores: { UAE: 3.5, Germany: 3.6, Canada: 3.4, Australia: 3.1 },
    categoryScores: { "Operational Excellence": 3.7, Quality: 3.5, "Asset Management": 3.8, "Change Management": 2.9, "Data Management": 3.2, "AI Technologies": 2.7, Cybersecurity: 3.1, "WEF Assessment": 3.0 },
  },
  {
    sector: "Water",
    internalMaturity: 2.8,
    trend: [2.4, 2.5, 2.6, 2.7, 2.8],
    regionScores: { "Middle East & Africa": 3.0, Europe: 3.1, "North America": 2.9, "Asia Pacific": 2.5 },
    countryScores: { UAE: 3.1, France: 3.0, USA: 2.9, Singapore: 2.7 },
    categoryScores: { "Operational Excellence": 3.0, Quality: 2.9, "Asset Management": 3.2, "Change Management": 2.5, "Data Management": 2.7, "AI Technologies": 2.2, Cybersecurity: 2.8, "WEF Assessment": 3.0 },
  },
  {
    sector: "CPG",
    internalMaturity: 3.2,
    trend: [2.6, 2.8, 2.9, 3.1, 3.2],
    regionScores: { "Middle East & Africa": 3.1, Europe: 3.4, "North America": 3.3, "Asia Pacific": 3.0 },
    countryScores: { "Saudi Arabia": 3.0, Netherlands: 3.5, USA: 3.3, Thailand: 3.0 },
    categoryScores: { "Operational Excellence": 3.5, Quality: 3.7, "Asset Management": 3.1, "Change Management": 2.8, "Data Management": 3.0, "AI Technologies": 2.6, Cybersecurity: 3.0, "WEF Assessment": 3.1 },
  },
  {
    sector: "E&C",
    internalMaturity: 2.9,
    trend: [2.3, 2.5, 2.5, 2.8, 2.9],
    regionScores: { "Middle East & Africa": 3.0, Europe: 3.2, "North America": 2.9, "Asia Pacific": 2.6 },
    countryScores: { UAE: 3.2, Spain: 3.1, Mexico: 2.8, Japan: 2.9 },
    categoryScores: { "Operational Excellence": 3.1, Quality: 2.8, "Asset Management": 3.2, "Change Management": 2.7, "Data Management": 2.8, "AI Technologies": 2.5, Cybersecurity: 2.9, "WEF Assessment": 3.0 },
  },
];
