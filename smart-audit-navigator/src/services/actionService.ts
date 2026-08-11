import type { ActionId, ActionRole, Engagement, Priority } from "@/types";
import { sectorAnalytics } from "@/data/sectorAnalytics";
import { fallbackIndustryProfiles } from "@/data/industryIntelligence";
import { getEngagements } from "./engagementService";
import { getAssessmentProgress, getCategoryScore, getOverallScore } from "./scoringService";
import { getTranscriptSegments } from "./transcriptionService";
import { getArchitectureGapsForAssessment } from "./architectureMappingService";
import { getArchitectureProfile } from "./architectureService";

export type ActionAccent = "emerald" | "blue" | "amber" | "violet" | "rose" | "slate";

export interface ActionDefinition {
  id: ActionId;
  title: string;
  description: string;
  role: ActionRole;
  accent: ActionAccent;
  route: string;
  emptyStateMessage: string;
  nextCta: "Start Assessment" | "Start Discovery Workshop" | "Open Engagements";
}

export interface ActionMatch {
  engagement: Engagement;
  reason: string;
  priority: Priority;
  matchLabel: string;
  keyGap?: string;
}

const definition = (
  id: ActionId,
  title: string,
  description: string,
  role: ActionRole,
  accent: ActionAccent,
  emptyStateMessage: string,
  nextCta: ActionDefinition["nextCta"],
): ActionDefinition => ({ id, title, description, role, accent, route: `#/actions/${id}`, emptyStateMessage, nextCta });

const definitions: Record<ActionId, ActionDefinition> = {
  "review-low-maturity-engagements": definition("review-low-maturity-engagements", "Review low maturity engagements", "Clients with an overall or category maturity score at or below 2.5.", "Manager", "rose", "No maturity assessments currently fall at or below the low-maturity review threshold.", "Start Assessment"),
  "prioritize-high-priority-gaps": definition("prioritize-high-priority-gaps", "Prioritize high priority gaps", "Accepted gaps, low-scoring priority categories, and urgent workshop improvement areas.", "Manager", "amber", "No high priority gaps currently require portfolio prioritization.", "Open Engagements"),
  "review-pending-customer-inputs": definition("review-pending-customer-inputs", "Review pending customer inputs", "Engagements blocked by missing evidence, unanswered questions, or report-ready dependencies.", "Manager", "blue", "No engagements currently show a pending customer-input blocker.", "Open Engagements"),
  "review-offer-conversion": definition("review-offer-conversion", "Review offer conversion", "Submitted offers that have not yet translated into opportunities.", "Manager", "emerald", "No submitted offers are currently waiting for opportunity translation.", "Open Engagements"),
  "review-reports-and-handovers": definition("review-reports-and-handovers", "Review reports and handovers", "Reports ready for delivery and completed engagements with open handover activity.", "Manager", "violet", "No reports or handovers currently require review.", "Open Engagements"),
  "review-sector-gap": definition("review-sector-gap", "Review sector gap", "Clients in sectors whose internal profile trails the industry intelligence profile by 0.3 or more.", "Manager", "slate", "No sector currently exceeds the configured industry-gap attention threshold.", "Open Engagements"),
  "review-cybersecurity-gaps": definition("review-cybersecurity-gaps", "Review repeated Cybersecurity gaps", "Cybersecurity categories, findings, and workshop observations requiring executive validation.", "Manager", "rose", "No recurring Cybersecurity gap currently requires executive attention.", "Open Engagements"),
  "review-architecture-gaps": definition("review-architecture-gaps", "Review critical architecture gaps", "Architecture mappings marked as a gap or requiring validation.", "Manager", "violet", "No architecture mapping currently requires executive review.", "Open Engagements"),
  "review-legacy-critical-systems": definition("review-legacy-critical-systems", "Validate legacy and critical systems", "Engagements linked to legacy, retiring, or mission-critical architecture elements.", "Manager", "amber", "No linked legacy or mission-critical architecture element currently requires validation.", "Open Engagements"),
  "review-repeated-low-scores": definition("review-repeated-low-scores", "Review repeated low scores", "Clients showing low maturity across more than one saved assessment.", "Manager", "rose", "No client currently has repeated low maturity across engagements.", "Open Engagements"),
  "review-urgent-discovery-improvements": definition("review-urgent-discovery-improvements", "Review urgent discovery improvements", "Discovery Workshops with high urgency improvement areas.", "Manager", "amber", "No Discovery Workshop currently contains an urgent improvement area.", "Start Discovery Workshop"),
  "continue-in-progress-engagements": definition("continue-in-progress-engagements", "Continue in-progress engagements", "Draft and in-progress work that is ready for the next delivery step.", "Consultant", "blue", "No draft or in-progress engagements are currently waiting to be continued.", "Start Assessment"),
  "prepare-upcoming-workshops": definition("prepare-upcoming-workshops", "Prepare upcoming workshops", "Discovery workshops scheduled within the next 14 days or awaiting preparation.", "Consultant", "blue", "No upcoming Discovery Workshops currently require preparation.", "Start Discovery Workshop"),
  "review-transcript-themes": definition("review-transcript-themes", "Review transcript themes", "Engagements with saved transcript content and repeated or unresolved local themes.", "Consultant", "violet", "No saved transcripts currently contain themes awaiting review.", "Open Engagements"),
  "complete-findings-review": definition("complete-findings-review", "Complete findings review", "Completed questionnaires whose draft findings are still pending consultant review.", "Consultant", "amber", "No completed questionnaire is currently waiting for findings review.", "Open Engagements"),
  "generate-ready-reports": definition("generate-ready-reports", "Generate ready reports", "Report-ready engagements and reviewed findings that are ready to become customer outputs.", "Consultant", "emerald", "No engagement is currently ready for report generation.", "Open Engagements"),
  "follow-up-discovery-opportunities": definition("follow-up-discovery-opportunities", "Follow up discovery opportunities", "Completed or report-ready workshops with medium or high urgency improvement areas.", "Consultant", "rose", "No Discovery Workshop opportunity currently requires follow-up.", "Start Discovery Workshop"),
};

const managerAttentionIds: ActionId[] = [
  "review-low-maturity-engagements",
  "prioritize-high-priority-gaps",
  "review-sector-gap",
  "review-cybersecurity-gaps",
  "review-urgent-discovery-improvements",
  "review-architecture-gaps",
  "review-legacy-critical-systems",
  "review-repeated-low-scores",
];

const highestPriority = (priorities: Priority[]): Priority => priorities.includes("High") ? "High" : priorities.includes("Medium") ? "Medium" : "Low";

const lowestCategory = (engagement: Engagement) => {
  if (engagement.engagementType !== "Maturity Assessment") return undefined;
  return engagement.categories
    .map((category) => ({ category, score: getCategoryScore(category) }))
    .filter((item): item is { category: typeof engagement.categories[number]; score: number } => item.score !== null)
    .sort((a, b) => a.score - b.score)[0];
};

const transcriptTheme = (engagementId: string) => {
  const text = getTranscriptSegments(engagementId).map((segment) => segment.text.toLowerCase()).join(" ");
  const groups = [
    { label: "data visibility theme", terms: ["data", "dashboard", "visibility", "definition"] },
    { label: "ownership theme", terms: ["owner", "ownership", "sponsor", "responsible"] },
    { label: "handoff theme", terms: ["handoff", "procurement", "confirm", "separate"] },
    { label: "readiness theme", terms: ["readiness", "pilot", "value", "adoption"] },
  ];
  return groups.map((group) => ({ label: group.label, hits: group.terms.filter((term) => text.includes(term)).length })).sort((a, b) => b.hits - a.hits)[0];
};

const clientLowAssessmentCount = (clientName: string, engagements: Engagement[]) => engagements.filter((item) => {
  if (item.engagementType !== "Maturity Assessment" || item.clientName !== clientName) return false;
  const overall = getOverallScore(item);
  return (overall !== null && overall <= 2.5) || item.categories.some((category) => (getCategoryScore(category) ?? 5) <= 2.5);
}).length;

function matchAction(actionId: ActionId, engagement: Engagement, allEngagements: Engagement[]): ActionMatch | null {
  if (actionId === "review-low-maturity-engagements") {
    if (engagement.engagementType !== "Maturity Assessment") return null;
    const overall = getOverallScore(engagement);
    const lowest = lowestCategory(engagement);
    if ((overall !== null && overall <= 2.5) || (lowest?.score ?? 5) <= 2.5) {
      const reason = overall !== null && overall <= 2.5 ? `Overall score ${overall.toFixed(1)} / 5` : `${lowest?.category.name} is the lowest category at ${lowest?.score.toFixed(1)} / 5`;
      return { engagement, reason, priority: "High", matchLabel: "Low maturity", keyGap: lowest?.category.name };
    }
    return null;
  }

  if (actionId === "prioritize-high-priority-gaps") {
    if (engagement.engagementType === "Maturity Assessment") {
      const accepted = engagement.gaps?.find((gap) => gap.state === "Accepted" && gap.severity === "High");
      const category = engagement.categories.find((item) => item.priority === "High" && (getCategoryScore(item) ?? 5) <= 3);
      if (accepted || category) return { engagement, reason: accepted ? "High priority accepted gap captured" : `${category?.name} is High priority at ${(getCategoryScore(category!) ?? 0).toFixed(1)} / 5`, priority: "High", matchLabel: "High priority gap", keyGap: accepted?.title ?? category?.name };
    } else {
      const area = engagement.improvementAreas.find((item) => item.urgency === "High");
      if (area) return { engagement, reason: "High priority improvement area captured", priority: "High", matchLabel: "High priority gap", keyGap: area.title };
    }
    return null;
  }

  if (actionId === "review-cybersecurity-gaps") {
    if (engagement.engagementType === "Maturity Assessment") {
      const category = engagement.categories.find((item) => item.name === "Cybersecurity");
      const score = category ? getCategoryScore(category) : null;
      const gap = engagement.gaps?.find((item) => item.category === "Cybersecurity" && item.state !== "Rejected");
      if ((score !== null && score <= 3) || gap) return { engagement, reason: gap ? `${gap.sourceQuestionCode ? `${gap.sourceQuestionCode} · ` : ""}${gap.title}` : `Cybersecurity score ${score?.toFixed(1)} / 5`, priority: gap?.severity ?? (score !== null && score <= 2.5 ? "High" : "Medium"), matchLabel: "Cybersecurity gap", keyGap: gap?.title ?? "Cybersecurity" };
    } else {
      const area = engagement.improvementAreas.find((item) => /cyber|identity|security|access|backup|incident/i.test(`${item.title} ${item.description} ${item.evidence}`));
      if (area) return { engagement, reason: "Workshop captured a Cybersecurity-related improvement area", priority: area.urgency, matchLabel: "Cybersecurity gap", keyGap: area.title };
    }
    return null;
  }

  if (actionId === "review-architecture-gaps") {
    if (engagement.engagementType !== "Maturity Assessment") return null;
    const gaps = getArchitectureGapsForAssessment(engagement.id);
    if (!gaps.length) return null;
    const accepted = gaps.filter((item) => item.reviewState === "Accepted" || item.reviewState === "Edited").length;
    return { engagement, reason: `${gaps.length} architecture mapping${gaps.length === 1 ? "" : "s"} require review${accepted ? `; ${accepted} accepted` : ""}`, priority: gaps.some((item) => item.status === "Gap identified") ? "High" : "Medium", matchLabel: "Architecture gap", keyGap: gaps[0]?.gapDescription || "Architecture alignment" };
  }

  if (actionId === "review-legacy-critical-systems") {
    const profile = getArchitectureProfile(engagement.architectureProfileId);
    if (!profile) return null;
    const elements = profile.elements.filter((item) => item.lifecycleState === "Legacy" || item.lifecycleState === "Retiring" || item.criticality === "Mission Critical");
    if (!elements.length) return null;
    const missionCritical = elements.filter((item) => item.criticality === "Mission Critical").length;
    return { engagement, reason: `${elements.length} legacy, retiring, or mission-critical element${elements.length === 1 ? "" : "s"} linked to this engagement`, priority: missionCritical ? "High" : "Medium", matchLabel: "Legacy / critical architecture", keyGap: elements[0].name };
  }

  if (actionId === "review-repeated-low-scores") {
    if (engagement.engagementType !== "Maturity Assessment") return null;
    const count = clientLowAssessmentCount(engagement.clientName, allEngagements);
    if (count < 2) return null;
    return { engagement, reason: `${engagement.clientName} has ${count} assessments with a low overall or category score`, priority: "High", matchLabel: "Repeated low score", keyGap: lowestCategory(engagement)?.category.name };
  }

  if (actionId === "review-urgent-discovery-improvements") {
    if (engagement.engagementType !== "Discovery Workshop") return null;
    const urgent = engagement.improvementAreas.filter((area) => area.urgency === "High");
    if (!urgent.length) return null;
    return { engagement, reason: `${urgent.length} urgent improvement area${urgent.length === 1 ? "" : "s"} captured in discovery`, priority: "High", matchLabel: "Urgent discovery improvement", keyGap: urgent[0].title };
  }

  if (actionId === "review-pending-customer-inputs") {
    const notesPending = "notes" in engagement && engagement.notes?.toLowerCase().includes("pending");
    if (engagement.engagementType === "Maturity Assessment") {
      const unanswered = engagement.categories.flatMap((category) => category.questions).filter((question) => !question.skipped && typeof question.score !== "number").length;
      if (notesPending || unanswered > 0 || engagement.status === "High Risk") return { engagement, reason: notesPending ? "Customer evidence is explicitly marked pending" : unanswered ? `${unanswered} assessment question${unanswered === 1 ? "" : "s"} still need input` : "High-risk status indicates an open customer dependency", priority: engagement.status === "High Risk" ? "High" : "Medium", matchLabel: "Pending customer input", keyGap: lowestCategory(engagement)?.category.name };
    } else {
      const missingTopicNotes = engagement.agenda.filter((topic) => !topic.notes.trim()).length;
      if ((engagement.status === "Draft" || engagement.status === "In Progress") && (missingTopicNotes > 0 || !engagement.purpose.trim())) return { engagement, reason: `${missingTopicNotes || 1} workshop input${missingTopicNotes === 1 ? "" : "s"} still need confirmation`, priority: "Medium", matchLabel: "Pending customer input", keyGap: engagement.improvementAreas[0]?.title };
    }
    return null;
  }

  if (actionId === "review-offer-conversion") {
    if (engagement.engagementType === "Maturity Assessment" && engagement.offerStatus === "Submitted") return { engagement, reason: "Offer submitted, opportunity not translated", priority: "Medium", matchLabel: "Offer conversion", keyGap: lowestCategory(engagement)?.category.name };
    return null;
  }

  if (actionId === "review-reports-and-handovers") {
    if (engagement.reportStatus === "Ready" || (engagement.status === "Completed" && engagement.reportStatus !== "Handed Over")) return { engagement, reason: engagement.reportStatus === "Ready" ? "Report ready for handover" : "Engagement completed, handover not completed", priority: engagement.reportStatus === "Ready" ? "High" : "Medium", matchLabel: "Report handover", keyGap: engagement.engagementType === "Maturity Assessment" ? lowestCategory(engagement)?.category.name : engagement.improvementAreas[0]?.title };
    return null;
  }

  if (actionId === "review-sector-gap") {
    const internal = sectorAnalytics.find((item) => item.sector === engagement.sector)?.internalMaturity ?? 0;
    const industry = fallbackIndustryProfiles[engagement.sector].industryMaturityIndex;
    const gap = Number((internal - industry).toFixed(1));
    if (gap <= -0.3) return { engagement, reason: `${engagement.sector} is ${Math.abs(gap).toFixed(1)} below its industry intelligence profile`, priority: "Medium", matchLabel: "Sector gap", keyGap: engagement.engagementType === "Maturity Assessment" ? lowestCategory(engagement)?.category.name : engagement.improvementAreas[0]?.title };
    return null;
  }

  if (actionId === "continue-in-progress-engagements") {
    if (engagement.status === "Draft" || engagement.status === "In Progress") {
      const progress = engagement.engagementType === "Maturity Assessment" ? getAssessmentProgress(engagement) : Math.min(100, 20 + engagement.agenda.filter((topic) => topic.notes.trim()).length * 8 + engagement.improvementAreas.length * 12);
      return { engagement, reason: `${progress}% delivery capture complete`, priority: engagement.status === "Draft" ? "Medium" : "High", matchLabel: "In progress", keyGap: engagement.engagementType === "Maturity Assessment" ? lowestCategory(engagement)?.category.name : engagement.improvementAreas[0]?.title };
    }
    return null;
  }

  if (actionId === "prepare-upcoming-workshops") {
    if (engagement.engagementType !== "Discovery Workshop") return null;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const days = Math.ceil((new Date(engagement.workshopDate).getTime() - today.getTime()) / 86_400_000);
    if ((days >= 0 && days <= 14) || (engagement.status === "Draft" && days >= 0)) return { engagement, reason: days === 0 ? "Workshop is scheduled today" : `Workshop is scheduled in ${days} day${days === 1 ? "" : "s"}`, priority: days <= 3 ? "High" : "Medium", matchLabel: "Upcoming workshop", keyGap: engagement.improvementAreas[0]?.title };
    return null;
  }

  if (actionId === "review-transcript-themes") {
    const segments = getTranscriptSegments(engagement.id);
    if (!segments.length) return null;
    const theme = transcriptTheme(engagement.id);
    return { engagement, reason: `Transcript contains ${theme?.label ?? "themes awaiting conversion into notes"}`, priority: segments.length > 1 ? "Medium" : "Low", matchLabel: "Transcript theme", keyGap: engagement.engagementType === "Maturity Assessment" ? lowestCategory(engagement)?.category.name : engagement.improvementAreas[0]?.title };
  }

  if (actionId === "complete-findings-review") {
    if (engagement.engagementType === "Maturity Assessment" && !engagement.findingsReviewComplete && getAssessmentProgress(engagement) >= 100) return { engagement, reason: "Questionnaire complete; draft findings still need review", priority: "High", matchLabel: "Findings review", keyGap: lowestCategory(engagement)?.category.name };
    return null;
  }

  if (actionId === "generate-ready-reports") {
    if (engagement.status === "Report Ready" || (engagement.engagementType === "Maturity Assessment" && Boolean(engagement.findingsReviewComplete) && engagement.reportStatus === "Not Started")) return { engagement, reason: engagement.status === "Report Ready" ? "Engagement is marked Report Ready" : "Findings accepted, report not generated", priority: "Medium", matchLabel: "Report ready", keyGap: engagement.engagementType === "Maturity Assessment" ? lowestCategory(engagement)?.category.name : engagement.improvementAreas[0]?.title };
    return null;
  }

  if (actionId === "follow-up-discovery-opportunities") {
    if (engagement.engagementType !== "Discovery Workshop") return null;
    const areas = engagement.improvementAreas.filter((area) => area.urgency === "High" || area.urgency === "Medium");
    if (areas.length && (engagement.status === "Completed" || engagement.status === "Report Ready" || engagement.reportStatus === "Ready" || engagement.reportStatus === "Handed Over")) return { engagement, reason: `${areas.length} ${areas.length === 1 ? "improvement area is" : "improvement areas are"} ready for opportunity follow-up`, priority: highestPriority(areas.map((area) => area.urgency)), matchLabel: "Discovery opportunity", keyGap: areas[0].title };
    return null;
  }

  return null;
}

export function getActionDefinition(actionId: string): ActionDefinition | undefined {
  return definitions[actionId as ActionId];
}

export function applyActionFilter(actionId: ActionId, engagements: Engagement[] = getEngagements()): ActionMatch[] {
  return engagements
    .map((engagement) => matchAction(actionId, engagement, engagements))
    .filter((match): match is ActionMatch => Boolean(match))
    .sort((a, b) => {
      const rank = { High: 3, Medium: 2, Low: 1 } as const;
      return rank[b.priority] - rank[a.priority] || new Date(b.engagement.workshopDate).getTime() - new Date(a.engagement.workshopDate).getTime();
    });
}

export function getActionClientList(actionId: ActionId) {
  return applyActionFilter(actionId, getEngagements());
}

/** Retained for search and compatibility; the Manager dashboard no longer renders an action-card grid. */
export function getManagerActionCards() {
  return managerAttentionIds.map((id) => definitions[id]);
}

export function getManagerAttentionActions() {
  return managerAttentionIds.map((id) => definitions[id]);
}

export function getConsultantActionCards() {
  return (Object.values(definitions) as ActionDefinition[]).filter((item) => item.role === "Consultant");
}
