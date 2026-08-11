import { fallbackIndustryProfiles } from "@/data/industryIntelligence";
import type { IndustryBenchmarkProfile, IndustrySourceStatus, Sector, SectorAnalyticsRecord } from "@/types";
import { getStored, setStored, storageKeys } from "./storageService";

const CACHE_HOURS = 24;

type IndustryCacheEntry = {
  savedAt: string;
  data: IndustryBenchmarkProfile;
};

type IndustryCache = Partial<Record<Sector, IndustryCacheEntry>>;

export function getIndustrySourceStatus(): IndustrySourceStatus {
  const enabled = import.meta.env.VITE_LUMINA_WEF_ENABLED === "true";
  const url = import.meta.env.VITE_LUMINA_WEF_SOURCE_URL;
  if (!enabled) return "using-fallback";
  if (!url) return "requires-configuration";
  return "configured";
}

export function getCachedIndustrySignals(sector: Sector) {
  const cache = getStored<IndustryCache>(storageKeys.industryCache, {});
  const entry = cache[sector];
  if (!entry) return null;
  const age = Date.now() - new Date(entry.savedAt).getTime();
  if (age > CACHE_HOURS * 60 * 60 * 1000) return null;
  return entry.data;
}

export function saveIndustrySignalsCache(sector: Sector, data: IndustryBenchmarkProfile) {
  const cache = getStored<IndustryCache>(storageKeys.industryCache, {});
  cache[sector] = { savedAt: new Date().toISOString(), data };
  setStored(storageKeys.industryCache, cache);
}

export function getFallbackIndustryProfile(sector: Sector): IndustryBenchmarkProfile {
  return { ...fallbackIndustryProfiles[sector], sourceStatus: "using-fallback" };
}

function isProfile(value: unknown): value is IndustryBenchmarkProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<IndustryBenchmarkProfile>;
  return typeof profile.industryMaturityIndex === "number" && Array.isArray(profile.signals);
}

export async function fetchLuminaWefIndustrySignals(sector: Sector): Promise<IndustryBenchmarkProfile> {
  const url = import.meta.env.VITE_LUMINA_WEF_SOURCE_URL;
  if (!url) throw new Error("Industry source is not configured");
  const endpoint = new URL(url);
  endpoint.searchParams.set("sector", sector);
  const headers: Record<string, string> = { Accept: "application/json" };
  const key = import.meta.env.VITE_WEF_STRATEGIC_INTELLIGENCE_KEY;
  if (key) headers.Authorization = `Bearer ${key}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(endpoint.toString(), { headers, signal: controller.signal, method: "GET" });
    if (!response.ok) throw new Error(`Industry source returned ${response.status}`);
    const data: unknown = await response.json();
    if (!isProfile(data)) throw new Error("Industry source response is not compatible");
    return {
      ...data,
      sector,
      sourceName: "Lumina / World Economic Forum",
      sourceStatus: "connected",
      lastUpdated: data.lastUpdated || new Date().toISOString(),
      signals: data.signals.map((signal) => ({ ...signal, sector, source: "Lumina / World Economic Forum" })),
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function refreshIndustrySignals(sector: Sector): Promise<IndustryBenchmarkProfile> {
  const cached = getCachedIndustrySignals(sector);
  const status = getIndustrySourceStatus();
  if (status === "using-fallback" || status === "requires-configuration" || status === "unavailable") {
    return cached ?? getFallbackIndustryProfile(sector);
  }

  try {
    const data = await fetchLuminaWefIndustrySignals(sector);
    saveIndustrySignalsCache(sector, data);
    return data;
  } catch (error) {
    console.error("Unable to refresh Lumina / World Economic Forum industry intelligence", error);
    return cached ?? getFallbackIndustryProfile(sector);
  }
}

export function compareSectorToIndustry(sectorAnalytics: SectorAnalyticsRecord, industryProfile: IndustryBenchmarkProfile) {
  const gap = Number((sectorAnalytics.internalMaturity - industryProfile.industryMaturityIndex).toFixed(1));
  const attention = gap <= -0.5 ? "High" : gap < 0 ? "Medium" : "Low";
  return {
    sector: sectorAnalytics.sector,
    internalMaturity: sectorAnalytics.internalMaturity,
    industryIntelligenceIndex: industryProfile.industryMaturityIndex,
    gap,
    trend: sectorAnalytics.trend[sectorAnalytics.trend.length - 1] - sectorAnalytics.trend[0],
    attention,
  } as const;
}
