import { defaultCpgFramework } from "@/data/cpgFramework";
import { demoAssessments, demoTranscripts, demoWorkshops } from "@/data/demoData";
import { defaultAgendaTitles } from "@/data/discoveryWorkshopDefaults";
import type { Assessment, CpgFrameworkConfig, DiscoveryWorkshopRecord, Role, Sector, TranscriptSegment } from "@/types";
import {
  compatibleAssessments,
  compatibleCpgFramework,
  compatibleSector,
  compatibleTranscripts,
  compatibleWorkshops,
} from "./dataCompatibilityService";

export const storageKeys = {
  assessments: "sanAssessments",
  workshops: "sanDiscoveryWorkshops",
  questionBank: "sanCustomQuestionBank",
  subSegmentQuestionBank: "sanSubSegmentQuestionBank",
  cpgFramework: "sanCpgFramework",
  transcripts: "sanTranscripts",
  activeRole: "sanActiveRole",
  theme: "sanTheme",
  industryCache: "luminaWefIndustryCache",
  discoveryDefaults: "sanDiscoveryDefaults",
  seeded: "sanSeeded",
  schemaVersion: "sanSchemaVersion",
  recoveryBackup: "sanRecoveryBackup",
  architectureProfiles: "sanArchitectureProfiles",
  referenceArchitectures: "sanReferenceArchitectures",
  architectureMappings: "sanArchitectureMappings",
  commercialRecords: "sanCommercialRecords",
} as const;

const CURRENT_SCHEMA_VERSION = 5;
const legacyAssessmentKeys = ["sanPreviousAssessments", "previousAssessments"];
const legacyWorkshopKeys = ["sanWorkshops", "discoveryWorkshops"];
const legacyDiscoveryDefaultsKeys = ["sanDiscoveryWorkshopDefaults", "discoveryWorkshopDefaults"];

const hasStorage = () => {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.localStorage);
  } catch {
    return false;
  }
};

const hasKey = (key: string) => {
  if (!hasStorage()) return false;
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function shapeMatches<T>(value: unknown, fallback: T) {
  if (value === null || value === undefined) return false;
  if (Array.isArray(fallback)) return Array.isArray(value);
  if (fallback !== null && typeof fallback === "object") return isObject(value);
  if (fallback === null) return true;
  return typeof value === typeof fallback;
}

function backupUnreadableValue(key: string, raw: string) {
  if (key === storageKeys.recoveryBackup || !hasStorage()) return;
  try {
    const existingRaw = window.localStorage.getItem(storageKeys.recoveryBackup);
    const existing = existingRaw ? JSON.parse(existingRaw) as Record<string, unknown> : {};
    existing[key] = { savedAt: new Date().toISOString(), raw };
    window.localStorage.setItem(storageKeys.recoveryBackup, JSON.stringify(existing));
  } catch (error) {
    console.error("Unable to preserve an unreadable local workspace value", error);
  }
}

function readUnknown(key: string): unknown {
  if (!hasStorage()) return undefined;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch (error) {
    console.error(`Unable to read ${key}`, error);
    if (raw !== null) backupUnreadableValue(key, raw);
    return undefined;
  }
}

export function getStored<T>(key: string, fallback: T): T {
  const value = readUnknown(key);
  return shapeMatches(value, fallback) ? (value as T) : fallback;
}

export function setStored<T>(key: string, value: T) {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("san-storage", { detail: { key } }));
  } catch (error) {
    console.error(`Unable to save ${key}`, error);
  }
}

export function removeStored(key: string) {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent("san-storage", { detail: { key } }));
  } catch (error) {
    console.error(`Unable to remove ${key}`, error);
  }
}

export function normalizeSector(value: unknown): Sector {
  return compatibleSector(value);
}

type ExtractedArray = { items: unknown[]; recognized: boolean };

function extractArray(value: unknown, wrapperKeys: string[]): ExtractedArray {
  if (Array.isArray(value)) return { items: value, recognized: true };
  if (isObject(value)) {
    for (const key of wrapperKeys) {
      if (Array.isArray(value[key])) return { items: value[key] as unknown[], recognized: true };
    }
  }
  return { items: [], recognized: value === undefined };
}

function readArrayKey(key: string, wrapperKeys: string[]) {
  const value = readUnknown(key);
  const extracted = extractArray(value, wrapperKeys);
  if (hasKey(key) && !extracted.recognized) {
    try {
      backupUnreadableValue(key, JSON.stringify(value) ?? String(value));
    } catch {
      backupUnreadableValue(key, String(value));
    }
  }
  return extracted.items;
}

function backupUnexpectedObject(key: string, value: unknown) {
  if (!hasKey(key) || isObject(value)) return;
  try {
    backupUnreadableValue(key, JSON.stringify(value) ?? String(value));
  } catch {
    backupUnreadableValue(key, String(value));
  }
}

function migrateAssessments() {
  const legacy = legacyAssessmentKeys.flatMap((key) => readArrayKey(key, ["assessments", "records", "items", "data"]));
  if (!hasKey(storageKeys.assessments) && !legacy.length) return;
  const current = readArrayKey(storageKeys.assessments, ["assessments", "records", "items", "data"]);
  setStored(storageKeys.assessments, compatibleAssessments([...current, ...legacy]));
}

function migrateWorkshops() {
  const legacy = legacyWorkshopKeys.flatMap((key) => readArrayKey(key, ["workshops", "discoveryWorkshops", "records", "items", "data"]));
  if (!hasKey(storageKeys.workshops) && !legacy.length) return;
  const current = readArrayKey(storageKeys.workshops, ["workshops", "discoveryWorkshops", "records", "items", "data"]);
  setStored(storageKeys.workshops, compatibleWorkshops([...current, ...legacy]));
}

function migrateTranscripts() {
  if (!hasKey(storageKeys.transcripts)) return;
  const current = readArrayKey(storageKeys.transcripts, ["transcripts", "segments", "records", "items", "data"]);
  setStored(storageKeys.transcripts, compatibleTranscripts(current));
}

function migrateIndustryCache() {
  const cache = readUnknown(storageKeys.industryCache);
  if (!isObject(cache) || (!cache.ENC && !cache.OPG && !cache.EC)) return;
  const next: Record<string, unknown> = {
    ...cache,
    "E&C": cache["E&C"] ?? cache.ENC ?? cache.OPG ?? cache.EC,
  };
  delete next.ENC;
  delete next.OPG;
  delete next.EC;
  setStored(storageKeys.industryCache, next);
}

export function migrateLocalData() {
  if (!hasStorage()) return;
  migrateAssessments();
  migrateWorkshops();
  migrateTranscripts();
  migrateIndustryCache();

  if (hasKey(storageKeys.questionBank)) {
    const questionBank = readUnknown(storageKeys.questionBank);
    backupUnexpectedObject(storageKeys.questionBank, questionBank);
  }
  if (hasKey(storageKeys.cpgFramework)) {
    const framework = readUnknown(storageKeys.cpgFramework);
    backupUnexpectedObject(storageKeys.cpgFramework, framework);
    setStored(storageKeys.cpgFramework, compatibleCpgFramework(framework));
  }
  if (!hasKey(storageKeys.discoveryDefaults)) {
    const legacyDefaults = legacyDiscoveryDefaultsKeys
      .map((key) => readUnknown(key))
      .find((value) => Array.isArray(value));
    if (legacyDefaults) setStored(storageKeys.discoveryDefaults, legacyDefaults);
  }
  if (hasKey(storageKeys.discoveryDefaults)) {
    const defaults = getDiscoveryDefaultTopics();
    setStored(storageKeys.discoveryDefaults, defaults);
  }
  setStored(storageKeys.schemaVersion, CURRENT_SCHEMA_VERSION);
}

export function initializeLocalData() {
  if (!hasStorage()) return;
  migrateLocalData();

  const hasAssessments = hasKey(storageKeys.assessments);
  const hasWorkshops = hasKey(storageKeys.workshops);
  const hasTranscripts = hasKey(storageKeys.transcripts);

  if (!hasAssessments && !hasWorkshops && !hasTranscripts) {
    setStored(storageKeys.assessments, demoAssessments);
    setStored(storageKeys.workshops, demoWorkshops);
    setStored(storageKeys.transcripts, demoTranscripts);
    setStored(storageKeys.seeded, true);
  } else {
    if (!hasAssessments) setStored(storageKeys.assessments, [] as Assessment[]);
    if (!hasWorkshops) setStored(storageKeys.workshops, [] as DiscoveryWorkshopRecord[]);
    if (!hasTranscripts) setStored(storageKeys.transcripts, [] as TranscriptSegment[]);
  }

  if (!hasKey(storageKeys.activeRole)) setStored<Role>(storageKeys.activeRole, "Manager");
  if (!hasKey(storageKeys.theme)) setStored(storageKeys.theme, "light");
  if (!hasKey(storageKeys.cpgFramework)) setStored<CpgFrameworkConfig>(storageKeys.cpgFramework, defaultCpgFramework);
}

export function getNormalizedAssessments(): Assessment[] {
  return compatibleAssessments(readUnknown(storageKeys.assessments));
}

export function getNormalizedDiscoveryWorkshops(): DiscoveryWorkshopRecord[] {
  return compatibleWorkshops(readUnknown(storageKeys.workshops));
}

export function getNormalizedTranscripts(): TranscriptSegment[] {
  return compatibleTranscripts(readUnknown(storageKeys.transcripts));
}

export function getCpgFrameworkConfig(): CpgFrameworkConfig {
  return compatibleCpgFramework(readUnknown(storageKeys.cpgFramework));
}

export function getDiscoveryDefaultTopics(): string[] {
  const value = readUnknown(storageKeys.discoveryDefaults);
  const topics = Array.isArray(value)
    ? value.map((item) => typeof item === "string" ? item.trim() : "").filter(Boolean)
    : [];
  return topics.length ? topics : [...defaultAgendaTitles];
}

export function getActiveRole(): Role {
  const role = getStored<Role>(storageKeys.activeRole, "Manager");
  return role === "Consultant" || role === "Admin" ? role : "Manager";
}

export function setActiveRole(role: Role) {
  setStored(storageKeys.activeRole, role);
}

export function getTheme(): "light" | "dark" {
  return getStored<"light" | "dark">(storageKeys.theme, "light") === "dark" ? "dark" : "light";
}

export function setTheme(theme: "light" | "dark") {
  setStored(storageKeys.theme, theme);
}

export function repairWorkspaceData() {
  initializeLocalData();
}

export function subscribeToStorage(callback: (key?: string) => void) {
  const localHandler = (event: Event) => callback((event as CustomEvent<{ key?: string }>).detail?.key);
  const nativeHandler = (event: StorageEvent) => callback(event.key ?? undefined);
  window.addEventListener("san-storage", localHandler);
  window.addEventListener("storage", nativeHandler);
  return () => {
    window.removeEventListener("san-storage", localHandler);
    window.removeEventListener("storage", nativeHandler);
  };
}
