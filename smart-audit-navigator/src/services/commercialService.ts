import { demoCommercialRecords } from "@/data/commercialData";
import { uid } from "@/lib/utils";
import type { CommercialRecord, CommercialStage, Sector } from "@/types";
import { sectors } from "@/types";
import { getStored, setStored, storageKeys } from "./storageService";

export type CommercialPeriod = "This Month" | "This Quarter" | "Year to Date" | "All Time";

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const validStage = (value: unknown): CommercialStage => value === "Translated" || value === "Transferred" ? value : "Submitted";

const normalizeRecord = (value: unknown, index: number): CommercialRecord | null => {
  if (!isObject(value)) return null;
  const clientName = text(value.clientName).trim();
  const offerTitle = text(value.offerTitle).trim();
  if (!clientName || !offerTitle) return null;
  const now = new Date().toISOString();
  const stage = validStage(value.currentStage);
  const amount = Number(value.offerValueAED);
  return {
    id: text(value.id) || `commercial-${index + 1}`,
    clientId: text(value.clientId) || undefined,
    clientName,
    engagementId: text(value.engagementId) || undefined,
    sector: sectors.includes(value.sector as Sector) ? value.sector as Sector : "MMM",
    subSegment: text(value.subSegment) || undefined,
    region: text(value.region, "Not specified"),
    country: text(value.country, "Not specified"),
    consultantName: text(value.consultantName) || undefined,
    offerTitle,
    offerValueAED: Number.isFinite(amount) ? Math.max(0, amount) : 0,
    currentStage: stage,
    submittedAt: text(value.submittedAt, now.slice(0, 10)),
    transferredAt: stage === "Transferred" || stage === "Translated" ? text(value.transferredAt) || undefined : undefined,
    translatedAt: stage === "Translated" ? text(value.translatedAt) || undefined : undefined,
    notes: text(value.notes) || undefined,
    createdAt: text(value.createdAt, now),
    updatedAt: text(value.updatedAt, now),
  };
};

export function getCommercialRecords() {
  const raw = getStored<unknown>(storageKeys.commercialRecords, null);
  if (!Array.isArray(raw)) {
    setStored(storageKeys.commercialRecords, demoCommercialRecords);
    return demoCommercialRecords.map((record) => ({ ...record }));
  }
  return raw.map(normalizeRecord).filter((item): item is CommercialRecord => Boolean(item));
}

export function getCommercialRecord(id?: string) {
  return id ? getCommercialRecords().find((record) => record.id === id) : undefined;
}

export function getCommercialRecordForEngagement(engagementId: string) {
  return getCommercialRecords().find((record) => record.engagementId === engagementId);
}

export function validateCommercialRecord(record: Pick<CommercialRecord, "offerValueAED" | "currentStage" | "submittedAt" | "transferredAt" | "translatedAt">) {
  const errors: string[] = [];
  if (!Number.isFinite(record.offerValueAED) || record.offerValueAED < 0) errors.push("Offer value must be zero or greater.");
  if (!record.submittedAt) errors.push("Submitted date is required.");
  if ((record.currentStage === "Transferred" || record.currentStage === "Translated") && !record.transferredAt) errors.push("Transferred date is required for transferred or translated records.");
  if (record.currentStage === "Translated" && !record.translatedAt) errors.push("Translated date is required for translated records.");
  if (record.translatedAt && record.submittedAt && new Date(record.translatedAt).getTime() < new Date(record.submittedAt).getTime()) errors.push("Translated date cannot be before submitted date.");
  if (record.transferredAt && record.submittedAt && new Date(record.transferredAt).getTime() < new Date(record.submittedAt).getTime()) errors.push("Transferred date cannot be before submitted date.");
  if (record.translatedAt && record.transferredAt && new Date(record.translatedAt).getTime() < new Date(record.transferredAt).getTime()) errors.push("Translated date cannot be before transferred date.");
  return errors;
}

export function saveCommercialRecord(record: CommercialRecord) {
  const errors = validateCommercialRecord(record);
  if (errors.length) throw new Error(errors.join(" "));
  const records = getCommercialRecords();
  const index = records.findIndex((item) => item.id === record.id);
  const next = { ...record, updatedAt: new Date().toISOString() };
  if (index >= 0) records[index] = next;
  else records.unshift(next);
  setStored(storageKeys.commercialRecords, records);
  return next;
}

export function createCommercialRecord(input: Omit<CommercialRecord, "id" | "createdAt" | "updatedAt">) {
  const now = new Date().toISOString();
  return saveCommercialRecord({ ...input, id: uid("commercial"), createdAt: now, updatedAt: now });
}

export function deleteCommercialRecord(id: string) {
  setStored(storageKeys.commercialRecords, getCommercialRecords().filter((record) => record.id !== id));
}

export function filterCommercialPeriod(records: CommercialRecord[], period: CommercialPeriod, now = new Date()) {
  if (period === "All Time") return records;
  const start = new Date(now);
  if (period === "This Month") start.setDate(1);
  else if (period === "This Quarter") start.setMonth(Math.floor(now.getMonth() / 3) * 3, 1);
  else start.setMonth(0, 1);
  start.setHours(0, 0, 0, 0);
  return records.filter((record) => new Date(record.submittedAt).getTime() >= start.getTime());
}

export function getCommercialStageMetrics(records: CommercialRecord[]) {
  const submitted = records;
  const transferred = records.filter((record) => record.currentStage === "Transferred" || record.currentStage === "Translated");
  const translated = records.filter((record) => record.currentStage === "Translated");
  const summarize = (items: CommercialRecord[]) => ({ count: items.length, value: items.reduce((sum, record) => sum + record.offerValueAED, 0) });
  return {
    Submitted: summarize(submitted),
    Transferred: summarize(transferred),
    Translated: summarize(translated),
  };
}

export function getCommercialMatrix(records: CommercialRecord[]) {
  return sectors.map((sector) => {
    const sectorRecords = records.filter((record) => record.sector === sector);
    const stages = getCommercialStageMetrics(sectorRecords);
    return {
      sector,
      submitted: stages.Submitted,
      transferred: stages.Transferred,
      translated: stages.Translated,
      conversionRate: stages.Submitted.value > 0 ? stages.Translated.value / stages.Submitted.value : 0,
      pipelineValue: stages.Submitted.value,
    };
  });
}

export function getCommercialTrend(records: CommercialRecord[]) {
  const groups = new Map<string, CommercialRecord[]>();
  records.forEach((record) => {
    const key = record.submittedAt.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, values]) => ({ month, ...getCommercialStageMetrics(values) }));
}
