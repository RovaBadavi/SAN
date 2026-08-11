import type { Assessment, CategoryName, RoadmapCandidate } from "@/types";
import { getArchitectureGapsForAssessment } from "./architectureMappingService";
import { getArchitectureProfile } from "./architectureService";

export const roadmapHorizons: RoadmapCandidate["horizon"][] = ["30 Days", "90 Days", "180 Days", "365 Days"];

const architectureCategory = (cybersecurityImpact: string, technicalImpact: string): CategoryName => {
  const context = `${cybersecurityImpact} ${technicalImpact}`.toLowerCase();
  if (/cyber|identity|security|access/.test(context)) return "Cybersecurity";
  if (/asset|ot|edge|equipment|maintenance/.test(context)) return "Asset Management";
  return "Data Management";
};

export function getAcceptedRoadmap(assessment: Assessment) {
  const reviewed = (assessment.roadmapCandidates ?? []).filter((item) => item.state === "Accepted" || item.state === "Edited");
  const profile = getArchitectureProfile(assessment.architectureProfileId);
  const architectureItems = getArchitectureGapsForAssessment(assessment.id, true).map((mapping): RoadmapCandidate => {
    const element = profile?.elements.find((item) => item.id === mapping.clientElementId);
    const critical = element?.criticality === "Mission Critical" || element?.criticality === "High";
    return {
      id: `architecture-roadmap-${mapping.id}`,
      initiative: mapping.targetStateDirection.trim() || `Resolve architecture gap for ${element?.name ?? "mapped capability"}`,
      horizon: critical ? "90 Days" : "180 Days",
      category: architectureCategory(mapping.cybersecurityImpact, mapping.technicalImpact),
      priority: critical || mapping.status === "Gap identified" ? "High" : "Medium",
      status: "Planned",
      evidenceSource: `${mapping.sourceQuestionCode ? `Question ${mapping.sourceQuestionCode} · ` : ""}Architecture mapping${element ? ` · ${element.name}` : ""}`,
      confidence: mapping.status === "Gap identified" ? 0.9 : 0.75,
      state: mapping.reviewState,
      architectureMappingId: mapping.id,
    };
  });
  const existingMappingIds = new Set(reviewed.map((item) => item.architectureMappingId).filter(Boolean));
  return [...reviewed, ...architectureItems.filter((item) => !existingMappingIds.has(item.architectureMappingId))];
}

export function groupRoadmapByHorizon(items: RoadmapCandidate[]) {
  return Object.fromEntries(roadmapHorizons.map((horizon) => [horizon, items.filter((item) => item.horizon === horizon)])) as Record<
    RoadmapCandidate["horizon"],
    RoadmapCandidate[]
  >;
}

export function getGanttPosition(horizon: RoadmapCandidate["horizon"]) {
  const map = {
    "30 Days": { start: 0, span: 1 },
    "90 Days": { start: 1, span: 2 },
    "180 Days": { start: 3, span: 2 },
    "365 Days": { start: 5, span: 3 },
  } as const;
  return map[horizon];
}
