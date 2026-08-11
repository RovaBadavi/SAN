import type { Engagement } from "@/types";
import { getAssessments } from "./assessmentService";
import { getDiscoveryWorkshops } from "./discoveryWorkshopService";

export function getEngagements(): Engagement[] {
  return [...getAssessments(), ...getDiscoveryWorkshops()].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function getEngagement(id: string) {
  return getEngagements().find((engagement) => engagement.id === id);
}

export function getEngagementRoute(engagement: Engagement) {
  return engagement.engagementType === "Maturity Assessment"
    ? `#/assessment/${engagement.id}`
    : `#/discovery-workshop/${engagement.id}`;
}
