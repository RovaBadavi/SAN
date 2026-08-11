import { defaultReferenceArchitectures, demoArchitectureProfiles } from "@/data/architectureDefaults";
import { uid } from "@/lib/utils";
import type {
  ArchitectureConnection,
  ArchitectureElement,
  ArchitectureLayer,
  ClientArchitectureProfile,
  ReferenceArchitecture,
  Sector,
} from "@/types";
import { architectureLayers } from "@/types";
import { getStored, setStored, storageKeys } from "./storageService";

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;

const normalizeElement = (value: unknown, index: number): ArchitectureElement | null => {
  if (!isObject(value)) return null;
  const name = text(value.name).trim();
  if (!name) return null;
  const layer = architectureLayers.includes(value.layer as ArchitectureLayer)
    ? value.layer as ArchitectureLayer
    : "Applications and Systems";
  const lifecycleValues = ["Strategic", "Current", "Legacy", "Planned", "Retiring"] as const;
  const criticalityValues = ["Low", "Medium", "High", "Mission Critical"] as const;
  const viewValues = ["Current state", "Target state"] as const;
  return {
    id: text(value.id) || `architecture-element-${index + 1}`,
    name,
    layer,
    description: text(value.description),
    vendor: text(value.vendor) || undefined,
    version: text(value.version) || undefined,
    owner: text(value.owner, "Unassigned"),
    businessFunction: text(value.businessFunction, "Not specified"),
    criticality: criticalityValues.includes(value.criticality as (typeof criticalityValues)[number]) ? value.criticality as ArchitectureElement["criticality"] : "Medium",
    lifecycleState: lifecycleValues.includes(value.lifecycleState as (typeof lifecycleValues)[number]) ? value.lifecycleState as ArchitectureElement["lifecycleState"] : "Current",
    hostingModel: text(value.hostingModel, "Not specified"),
    regionSite: text(value.regionSite, "Not specified"),
    dataHandled: text(value.dataHandled),
    interfacesDependencies: Array.isArray(value.interfacesDependencies) ? value.interfacesDependencies.map(String) : [],
    constraints: text(value.constraints),
    knownRisks: text(value.knownRisks),
    notes: text(value.notes),
    viewMode: viewValues.includes(value.viewMode as (typeof viewValues)[number]) ? value.viewMode as ArchitectureElement["viewMode"] : "Current state",
  };
};

const normalizeConnection = (value: unknown, index: number): ArchitectureConnection | null => {
  if (!isObject(value)) return null;
  const sourceElementId = text(value.sourceElementId);
  const targetElementId = text(value.targetElementId);
  if (!sourceElementId || !targetElementId) return null;
  return {
    id: text(value.id) || `architecture-connection-${index + 1}`,
    sourceElementId,
    targetElementId,
    label: text(value.label) || undefined,
    dataFlow: text(value.dataFlow) || undefined,
  };
};

const normalizeProfile = (value: unknown, index: number): ClientArchitectureProfile | null => {
  if (!isObject(value)) return null;
  const clientName = text(value.clientName).trim();
  const siteName = text(value.siteName).trim();
  if (!clientName || !siteName) return null;
  const now = new Date().toISOString();
  const sector = ["MMM", "Water", "CPG", "E&C"].includes(text(value.sector)) ? text(value.sector) as Sector : undefined;
  return {
    id: text(value.id) || `architecture-profile-${index + 1}`,
    clientName,
    siteName,
    sector,
    region: text(value.region) || undefined,
    country: text(value.country) || undefined,
    name: text(value.name, `${clientName} · ${siteName} architecture`),
    description: text(value.description),
    elements: (Array.isArray(value.elements) ? value.elements : []).map(normalizeElement).filter((item): item is ArchitectureElement => Boolean(item)),
    connections: (Array.isArray(value.connections) ? value.connections : []).map(normalizeConnection).filter((item): item is ArchitectureConnection => Boolean(item)),
    createdAt: text(value.createdAt, now),
    updatedAt: text(value.updatedAt, now),
  };
};

export function getArchitectureProfiles() {
  const raw = getStored<unknown>(storageKeys.architectureProfiles, null);
  if (!Array.isArray(raw)) {
    setStored(storageKeys.architectureProfiles, demoArchitectureProfiles);
    return demoArchitectureProfiles.map((item) => ({ ...item, elements: item.elements.map((element) => ({ ...element })), connections: item.connections.map((connection) => ({ ...connection })) }));
  }
  return raw.map(normalizeProfile).filter((item): item is ClientArchitectureProfile => Boolean(item));
}

export function getArchitectureProfile(id?: string) {
  return id ? getArchitectureProfiles().find((profile) => profile.id === id) : undefined;
}

export function findArchitectureProfile(clientName: string, siteName?: string) {
  const client = clientName.trim().toLowerCase();
  const site = siteName?.trim().toLowerCase();
  return getArchitectureProfiles().find((profile) => profile.clientName.toLowerCase() === client && (!site || profile.siteName.toLowerCase() === site));
}

export function saveArchitectureProfile(profile: ClientArchitectureProfile) {
  const profiles = getArchitectureProfiles();
  const index = profiles.findIndex((item) => item.id === profile.id);
  const next = { ...profile, updatedAt: new Date().toISOString() };
  if (index >= 0) profiles[index] = next;
  else profiles.unshift(next);
  setStored(storageKeys.architectureProfiles, profiles);
  return next;
}

export function createArchitectureProfile(input: {
  clientName: string;
  siteName: string;
  sector?: Sector;
  region?: string;
  country?: string;
  name?: string;
  description?: string;
}) {
  const now = new Date().toISOString();
  return saveArchitectureProfile({
    id: uid("architecture-profile"),
    clientName: input.clientName,
    siteName: input.siteName,
    sector: input.sector,
    region: input.region,
    country: input.country,
    name: input.name || `${input.clientName} · ${input.siteName} architecture`,
    description: input.description || "Reusable client/site architecture profile created from the engagement context.",
    elements: [],
    connections: [],
    createdAt: now,
    updatedAt: now,
  });
}

export function deleteArchitectureProfile(id: string) {
  setStored(storageKeys.architectureProfiles, getArchitectureProfiles().filter((profile) => profile.id !== id));
}

export function addArchitectureElement(profileId: string, input: Partial<ArchitectureElement> & Pick<ArchitectureElement, "name" | "layer">) {
  const profile = getArchitectureProfile(profileId);
  if (!profile) return undefined;
  const element: ArchitectureElement = {
    id: input.id || uid("architecture-element"),
    name: input.name,
    layer: input.layer,
    description: input.description ?? "",
    vendor: input.vendor,
    version: input.version,
    owner: input.owner ?? "Unassigned",
    businessFunction: input.businessFunction ?? "Not specified",
    criticality: input.criticality ?? "Medium",
    lifecycleState: input.lifecycleState ?? "Current",
    hostingModel: input.hostingModel ?? "Not specified",
    regionSite: input.regionSite ?? profile.siteName,
    dataHandled: input.dataHandled ?? "",
    interfacesDependencies: input.interfacesDependencies ?? [],
    constraints: input.constraints ?? "",
    knownRisks: input.knownRisks ?? "",
    notes: input.notes ?? "",
    viewMode: input.viewMode ?? "Current state",
  };
  saveArchitectureProfile({ ...profile, elements: [...profile.elements, element] });
  return element;
}

export function updateArchitectureElement(profileId: string, elementId: string, patch: Partial<ArchitectureElement>) {
  const profile = getArchitectureProfile(profileId);
  if (!profile) return undefined;
  const next = { ...profile, elements: profile.elements.map((element) => element.id === elementId ? { ...element, ...patch } : element) };
  return saveArchitectureProfile(next);
}

export function deleteArchitectureElement(profileId: string, elementId: string) {
  const profile = getArchitectureProfile(profileId);
  if (!profile) return;
  saveArchitectureProfile({
    ...profile,
    elements: profile.elements.filter((element) => element.id !== elementId),
    connections: profile.connections.filter((connection) => connection.sourceElementId !== elementId && connection.targetElementId !== elementId),
  });
}

export function addArchitectureConnection(profileId: string, connection: Omit<ArchitectureConnection, "id">) {
  const profile = getArchitectureProfile(profileId);
  if (!profile) return undefined;
  const next = { ...connection, id: uid("architecture-connection") };
  saveArchitectureProfile({ ...profile, connections: [...profile.connections, next] });
  return next;
}

export function updateArchitectureConnection(profileId: string, connectionId: string, patch: Partial<ArchitectureConnection>) {
  const profile = getArchitectureProfile(profileId);
  if (!profile) return undefined;
  const next = {
    ...profile,
    connections: profile.connections.map((connection) => connection.id === connectionId ? { ...connection, ...patch } : connection),
  };
  return saveArchitectureProfile(next);
}

export function deleteArchitectureConnection(profileId: string, connectionId: string) {
  const profile = getArchitectureProfile(profileId);
  if (!profile) return;
  saveArchitectureProfile({
    ...profile,
    connections: profile.connections.filter((connection) => connection.id !== connectionId),
  });
}

const normalizeReference = (value: unknown, index: number): ReferenceArchitecture | null => {
  if (!isObject(value)) return null;
  const name = text(value.name).trim();
  if (!name) return null;
  const now = new Date().toISOString();
  const provider = ["Schneider Electric", "Client", "Custom"].includes(text(value.provider))
    ? text(value.provider) as ReferenceArchitecture["provider"]
    : "Custom";
  return {
    id: text(value.id) || `reference-architecture-${index + 1}`,
    name,
    provider,
    version: text(value.version) || undefined,
    description: text(value.description),
    principles: Array.isArray(value.principles) ? value.principles.map(String) : [],
    layers: Array.isArray(value.layers) ? value.layers as ReferenceArchitecture["layers"] : [],
    active: Boolean(value.active),
    createdAt: text(value.createdAt, now),
    updatedAt: text(value.updatedAt, now),
  };
};

export function getReferenceArchitectures() {
  const raw = getStored<unknown>(storageKeys.referenceArchitectures, null);
  if (!Array.isArray(raw)) {
    setStored(storageKeys.referenceArchitectures, defaultReferenceArchitectures);
    return defaultReferenceArchitectures.map((item) => ({ ...item, layers: item.layers.map((layer) => ({ ...layer, capabilities: layer.capabilities.map((capability) => ({ ...capability })) })) }));
  }
  const normalized = raw.map(normalizeReference).filter((item): item is ReferenceArchitecture => Boolean(item));
  return normalized.length ? normalized : defaultReferenceArchitectures;
}

export function getReferenceArchitecture(id?: string) {
  return id ? getReferenceArchitectures().find((reference) => reference.id === id) : undefined;
}

export function saveReferenceArchitecture(reference: ReferenceArchitecture) {
  const records = getReferenceArchitectures();
  const index = records.findIndex((item) => item.id === reference.id);
  const next = { ...reference, updatedAt: new Date().toISOString() };
  if (index >= 0) records[index] = next;
  else records.unshift(next);
  setStored(storageKeys.referenceArchitectures, records);
  return next;
}

export function createReferenceArchitecture(input: Pick<ReferenceArchitecture, "name" | "provider" | "description"> & Partial<ReferenceArchitecture>) {
  const now = new Date().toISOString();
  return saveReferenceArchitecture({
    id: uid("reference-architecture"),
    name: input.name,
    provider: input.provider,
    version: input.version ?? "1.0",
    description: input.description,
    principles: input.principles ?? [],
    layers: input.layers ?? architectureLayers.map((layer, index) => ({ id: `layer-${index + 1}`, name: layer, description: "", capabilities: [] })),
    active: input.active ?? false,
    createdAt: now,
    updatedAt: now,
  });
}

export function setActiveReferenceArchitecture(id: string) {
  const next = getReferenceArchitectures().map((reference) => ({ ...reference, active: reference.id === id, updatedAt: new Date().toISOString() }));
  setStored(storageKeys.referenceArchitectures, next);
}
