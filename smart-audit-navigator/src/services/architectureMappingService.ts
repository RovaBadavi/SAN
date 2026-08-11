import { uid } from "@/lib/utils";
import type { ArchitectureMappingRecord, Assessment, ReviewState } from "@/types";
import { getStored, setStored, storageKeys } from "./storageService";
import { getArchitectureProfile, getReferenceArchitecture } from "./architectureService";

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;

const normalizeMapping = (value: unknown, index: number): ArchitectureMappingRecord | null => {
  if (!isObject(value)) return null;
  const assessmentId = text(value.assessmentId);
  const clientArchitectureProfileId = text(value.clientArchitectureProfileId);
  if (!assessmentId || !clientArchitectureProfileId) return null;
  const now = new Date().toISOString();
  const statusValues = ["Aligned", "Partially aligned", "Gap identified", "Not applicable", "Requires validation"] as const;
  const stateValues = ["Accepted", "Rejected", "Edited", "Pending review"] as const;
  return {
    id: text(value.id) || `architecture-mapping-${index + 1}`,
    assessmentId,
    clientArchitectureProfileId,
    clientElementId: text(value.clientElementId) || undefined,
    referenceArchitectureId: text(value.referenceArchitectureId) || undefined,
    referenceCapabilityId: text(value.referenceCapabilityId) || undefined,
    status: statusValues.includes(value.status as (typeof statusValues)[number]) ? value.status as ArchitectureMappingRecord["status"] : "Requires validation",
    evidence: text(value.evidence),
    gapDescription: text(value.gapDescription),
    businessImpact: text(value.businessImpact),
    technicalImpact: text(value.technicalImpact),
    cybersecurityImpact: text(value.cybersecurityImpact),
    targetStateDirection: text(value.targetStateDirection),
    reviewState: stateValues.includes(value.reviewState as (typeof stateValues)[number]) ? value.reviewState as ReviewState : "Pending review",
    sourceQuestionId: text(value.sourceQuestionId) || undefined,
    sourceQuestionCode: text(value.sourceQuestionCode) || undefined,
    transcriptSegmentIds: Array.isArray(value.transcriptSegmentIds) ? value.transcriptSegmentIds.map(String) : [],
    createdAt: text(value.createdAt, now),
    updatedAt: text(value.updatedAt, now),
  };
};

export function getArchitectureMappings() {
  const raw = getStored<unknown>(storageKeys.architectureMappings, []);
  return (Array.isArray(raw) ? raw : []).map(normalizeMapping).filter((item): item is ArchitectureMappingRecord => Boolean(item));
}

export function getArchitectureMappingsForAssessment(assessmentId: string) {
  return getArchitectureMappings().filter((mapping) => mapping.assessmentId === assessmentId);
}

export function getArchitectureMapping(id: string) {
  return getArchitectureMappings().find((mapping) => mapping.id === id);
}

export function saveArchitectureMapping(mapping: ArchitectureMappingRecord) {
  const mappings = getArchitectureMappings();
  const index = mappings.findIndex((item) => item.id === mapping.id);
  const next = { ...mapping, updatedAt: new Date().toISOString() };
  if (index >= 0) mappings[index] = next;
  else mappings.unshift(next);
  setStored(storageKeys.architectureMappings, mappings);
  return next;
}

export function createArchitectureMapping(input: Omit<ArchitectureMappingRecord, "id" | "createdAt" | "updatedAt">) {
  const now = new Date().toISOString();
  return saveArchitectureMapping({ ...input, id: uid("architecture-mapping"), createdAt: now, updatedAt: now });
}

export function deleteArchitectureMapping(id: string) {
  setStored(storageKeys.architectureMappings, getArchitectureMappings().filter((mapping) => mapping.id !== id));
}

export function ensureAssessmentArchitectureMappings(assessment: Assessment) {
  if (!assessment.architectureProfileId) return [];
  const existing = getArchitectureMappingsForAssessment(assessment.id);
  if (existing.length) return existing;
  const profile = getArchitectureProfile(assessment.architectureProfileId);
  if (!profile) return [];
  const reference = getReferenceArchitecture(assessment.referenceArchitectureId);
  const referenceCapabilities = reference?.layers.flatMap((layer) => layer.capabilities) ?? [];
  const created = profile.elements.map((element) => {
    const capability = referenceCapabilities.find((item) => item.layer === element.layer);
    return createArchitectureMapping({
      assessmentId: assessment.id,
      clientArchitectureProfileId: profile.id,
      clientElementId: element.id,
      referenceArchitectureId: reference?.id,
      referenceCapabilityId: capability?.id,
      status: element.lifecycleState === "Legacy" || element.knownRisks ? "Requires validation" : capability ? "Partially aligned" : "Requires validation",
      evidence: element.notes,
      gapDescription: element.lifecycleState === "Legacy" ? `${element.name} is marked as legacy and requires lifecycle, resilience, and dependency validation.` : element.knownRisks,
      businessImpact: element.criticality === "Mission Critical" ? "Potential impact to mission-critical operations and service continuity." : "Validate business impact with the accountable owner.",
      technicalImpact: element.constraints,
      cybersecurityImpact: element.layer === "Cybersecurity and Identity" || element.knownRisks.toLowerCase().includes("cyber") ? element.knownRisks : "Confirm security and identity implications during mapping review.",
      targetStateDirection: element.lifecycleState === "Legacy" ? "Define a staged target-state direction with dependency, migration, resilience, and ownership controls." : "Validate target-state fit against approved client and reference capabilities.",
      reviewState: "Pending review",
      transcriptSegmentIds: [],
    });
  });
  return created;
}

export function getArchitectureGapsForAssessment(assessmentId: string, acceptedOnly = false) {
  return getArchitectureMappingsForAssessment(assessmentId).filter((mapping) => {
    const gap = mapping.status === "Gap identified" || mapping.status === "Requires validation" || Boolean(mapping.gapDescription.trim());
    return gap && (!acceptedOnly || mapping.reviewState === "Accepted" || mapping.reviewState === "Edited");
  });
}

export function getCriticalArchitectureAttention() {
  return getArchitectureMappings().filter((mapping) =>
    (mapping.status === "Gap identified" || mapping.status === "Requires validation")
    && mapping.reviewState !== "Rejected",
  );
}
