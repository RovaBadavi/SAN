import { defaultCpgFramework } from "@/data/cpgFramework";
import { emptyCurrentState } from "@/data/discoveryWorkshopDefaults";
import { priorityMatrix } from "@/data/priorityMatrix";
import { normalizeSectorFocus } from "@/data/sectorSubSegments";
import { categoryNumbers } from "@/types";
import type {
  Assessment,
  AssessmentCategory,
  AssessmentQuestion,
  BrainstormNote,
  CategoryName,
  CpgFrameworkConfig,
  CurrentStateNotes,
  CustomerPriority,
  DiscoveryWorkshopRecord,
  DraftGap,
  DraftRecommendation,
  ImprovementArea,
  Priority,
  ReviewState,
  RoadmapCandidate,
  Sector,
  TranscriptSegment,
  WorkshopAgendaTopic,
} from "@/types";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const array = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : typeof value === "number" ? String(value) : fallback;
const first = (record: Record<string, unknown>, keys: string[], fallback = "") => {
  for (const key of keys) {
    const value = text(record[key]).trim();
    if (value) return value;
  }
  return fallback;
};
const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.map((item) => text(item).trim()).filter(Boolean)
    : typeof value === "string"
      ? value.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean)
      : [];
const number = (value: unknown) => {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : undefined;
};
const bool = (value: unknown) => value === true || value === "true" || value === "yes" || value === 1;
const hash = (value: string) => {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  return (result >>> 0).toString(36);
};
const id = (prefix: string, value: unknown, index: number) => {
  if (isObject(value) && first(value, ["id", "uuid", "key"])) return first(value, ["id", "uuid", "key"]);
  return `${prefix}-legacy-${hash(`${JSON.stringify(value) ?? ""}:${index}`)}`;
};
const date = (value: unknown, fallback: string) => {
  const candidate = text(value).trim();
  return candidate && !Number.isNaN(new Date(candidate).getTime()) ? candidate : fallback;
};

export const compatibleSector = (value: unknown): Sector => {
  const normalized = text(value).trim().toUpperCase();
  if (["ENC", "OPG", "EC", "E&C"].includes(normalized)) return "E&C";
  if (normalized === "WATER") return "Water";
  if (normalized === "CPG") return "CPG";
  return "MMM";
};

const sectorFocusValue = (record: Record<string, unknown>) => {
  const direct = first(record, ["sectorFocus", "subSegment", "subsegment", "cpgSubSegment", "focus"]);
  if (direct) return direct;
  if (!text(record.sector).trim() && !text(record.industry).trim()) return "";
  const legacySegment = first(record, ["segment"]);
  if (!legacySegment) return "";
  return ["MMM", "WATER", "CPG", "E&C", "ENC", "OPG", "EC"].includes(legacySegment.toUpperCase())
    ? ""
    : legacySegment;
};

const categoryName = (value: unknown): CategoryName | null => {
  const normalized = text(value).trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  const names: Record<string, CategoryName> = {
    "operational excellence": "Operational Excellence",
    operations: "Operational Excellence",
    operational: "Operational Excellence",
    quality: "Quality",
    "asset management": "Asset Management",
    assets: "Asset Management",
    maintenance: "Asset Management",
    "change management": "Change Management",
    change: "Change Management",
    "data management": "Data Management",
    data: "Data Management",
    "ai technologies": "AI Technologies",
    "ai technology": "AI Technologies",
    ai: "AI Technologies",
    analytics: "AI Technologies",
    "ai & analytics": "AI Technologies",
    cybersecurity: "Cybersecurity",
    "cyber security": "Cybersecurity",
    security: "Cybersecurity",
    "wef assessment": "WEF Assessment",
    wef: "WEF Assessment",
    sustainability: "WEF Assessment",
  };
  return names[normalized] ?? null;
};
const priority = (value: unknown, fallback: Priority = "Medium"): Priority => {
  const normalized = text(value).toLowerCase();
  if (normalized.startsWith("high") || ["critical", "urgent", "severe"].includes(normalized)) return "High";
  if (normalized.startsWith("low") || normalized === "minor") return "Low";
  return normalized.startsWith("medium") || normalized === "moderate" ? "Medium" : fallback;
};
const confidenceScore = (value: unknown, fallback = 0.65) => {
  const numeric = number(value);
  if (numeric !== undefined) return Math.min(1, Math.max(0, numeric > 1 ? numeric / 100 : numeric));
  const normalized = text(value).toLowerCase();
  if (normalized === "high") return 0.9;
  if (normalized === "medium" || normalized === "moderate") return 0.7;
  if (normalized === "low") return 0.45;
  return fallback;
};
const reviewState = (value: unknown): ReviewState => {
  const normalized = text(value).toLowerCase();
  if (normalized.includes("accept") || normalized.includes("approv")) return "Accepted";
  if (normalized.includes("reject")) return "Rejected";
  if (normalized.includes("edit") || normalized.includes("modif")) return "Edited";
  return "Pending review";
};
const engagementStatus = (value: unknown): Assessment["status"] => {
  const normalized = text(value).toLowerCase();
  if (normalized.includes("risk") || normalized.includes("block")) return "High Risk";
  if (normalized.includes("report") && normalized.includes("ready")) return "Report Ready";
  if (normalized.includes("complete") || normalized.includes("closed") || normalized.includes("offer") || normalized.includes("opportun")) return "Completed";
  if (normalized.includes("pending customer") || normalized.includes("progress") || normalized === "open" || normalized === "active") return "In Progress";
  return "Draft";
};
const reportStatus = (value: unknown): Assessment["reportStatus"] => {
  const normalized = text(value).toLowerCase();
  if (normalized.includes("hand") || normalized.includes("deliver") || normalized.includes("issued")) return "Handed Over";
  if (normalized.includes("ready") || normalized.includes("complete")) return "Ready";
  if (normalized.includes("draft") || normalized.includes("progress")) return "Draft";
  return "Not Started";
};

const fallbackCriteria = {
  1: "The capability is mainly understood at an awareness level and depends on informal or reactive practice.",
  2: "Basic practices exist, but visibility is inconsistent and processes are not standardized.",
  3: "A documented, repeatable standard is used with clear ownership and routine controls.",
  4: "The capability is measured, integrated, and proactively improved using reliable data and governance.",
  5: "The capability is optimized, adaptive, and digitally enabled with demonstrable outcomes.",
} as const;

const question = (
  value: unknown,
  index: number,
  source: AssessmentQuestion["source"],
  categoryHint: CategoryName = "Operational Excellence",
): AssessmentQuestion | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { text: value } : null;
  if (!record) return null;
  const questionText = first(record, ["text", "question", "prompt", "title", "label"]);
  if (!questionText) return null;
  const rawScore = number(record.score ?? record.rating ?? record.value);
  const score = rawScore === undefined ? undefined : Math.min(5, Math.max(1, Math.round(rawScore)));
  const sourceValue = first(record, ["source"]).toLowerCase();
  const normalizedSource = ["default", "admin", "cpg", "custom"].includes(sourceValue)
    ? (sourceValue as AssessmentQuestion["source"])
    : source;
  const kindValue = first(record, ["kind", "type"]).toLowerCase();
  const kind = ["default", "optional", "follow-up"].includes(kindValue)
    ? (kindValue as AssessmentQuestion["kind"])
    : "default";
  const prompts = strings(record.assessmentPrompts ?? record.followUpPrompts ?? record.prompts);
  const followUps = strings(record.followUpQuestions ?? record.followUps);
  const criteriaRecord = isObject(record.scoreCriteria) ? record.scoreCriteria : {};
  const scoreCriteria = {
    1: first(criteriaRecord, ["1"], fallbackCriteria[1]),
    2: first(criteriaRecord, ["2"], fallbackCriteria[2]),
    3: first(criteriaRecord, ["3"], fallbackCriteria[3]),
    4: first(criteriaRecord, ["4"], fallbackCriteria[4]),
    5: first(criteriaRecord, ["5"], fallbackCriteria[5]),
  };
  const title = first(record, ["title", "shortTitle"], questionText.split(/[?.:]/)[0].split(/\s+/).slice(0, 5).join(" "));
  return {
    ...record,
    id: id("question", value, index),
    code: first(record, ["code", "questionCode"], `${categoryNumbers[categoryHint]}.${index + 1}`),
    category: categoryHint,
    order: number(record.order) ?? index + 1,
    title,
    text: questionText,
    assessmentPrompts: prompts.length ? prompts : ["How is the current process performed?", "How is performance measured?", "What systems or data are used?", "What recurring issues are observed?"],
    scoreCriteria,
    score,
    source: normalizedSource,
    kind,
    observation: first(record, ["observation", "currentStateObservation", "currentState"]),
    evidence: first(record, ["evidence", "reason", "rationale", "scoreReason"]),
    evidenceGuidance: first(record, ["evidenceGuidance", "evidenceHint", "guidance"]),
    notes: first(record, ["notes", "comment", "comments", "context"]),
    followUpQuestions: followUps,
    followUps,
    followUpPrompts: prompts,
    evidenceHints: strings(record.evidenceHints ?? record.hints),
    architectureTags: strings(record.architectureTags) as AssessmentQuestion["architectureTags"],
    linkedArchitectureElementIds: strings(record.linkedArchitectureElementIds ?? record.architectureElementIds),
    tags: strings(record.tags),
    skipped: bool(record.skipped ?? record.isSkipped),
    skipReason: first(record, ["skipReason", "skippedReason", "notApplicableReason"]),
    transcriptSegmentIds: strings(record.transcriptSegmentIds ?? record.linkedTranscriptSegmentIds ?? record.transcriptIds),
  } as AssessmentQuestion;
};

const category = (value: unknown, index: number, sector: Sector, nameHint?: unknown): AssessmentCategory | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { name: value } : Array.isArray(value) ? { name: nameHint, questions: value } : null;
  if (!record) return null;
  const name = categoryName(record.name ?? record.category ?? record.title ?? record.section ?? nameHint);
  if (!name) return null;
  const questions = array(record.questions ?? record.items ?? record.prompts ?? record.answers)
    .map((item, questionIndex) => question(item, questionIndex, sector === "CPG" ? "cpg" : "default", name))
    .filter((item): item is AssessmentQuestion => Boolean(item));
  const override = number(record.reviewScoreOverride ?? record.manualScoreOverride ?? record.adjustedScore);
  return {
    ...record,
    id: id("category", value, index),
    name,
    priority: priority(record.priority, priorityMatrix[sector][name]),
    notes: first(record, ["notes", "comment", "summary"]),
    reviewScoreOverride: override === undefined ? undefined : Math.min(5, Math.max(1, override)),
    reviewEvidenceSummary: first(record, ["reviewEvidenceSummary", "evidenceSummary"]),
    questions,
  } as AssessmentCategory;
};

const categoryInputs = (record: Record<string, unknown>) => {
  const raw = record.categories ?? record.assessmentCategories ?? record.sections;
  if (Array.isArray(raw)) return raw.map((value) => ({ value, hint: undefined as unknown }));
  if (isObject(raw)) return Object.entries(raw).map(([hint, value]) => ({ value, hint }));
  const selected = array(record.selectedCategories ?? record.categorySelection);
  if (selected.length) return selected.map((value) => ({ value: typeof value === "string" ? { name: value, questions: [] } : value, hint: undefined as unknown }));
  return [];
};

const gap = (value: unknown, index: number, fallback: CategoryName): DraftGap | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { title: value, description: value } : null;
  if (!record) return null;
  const title = first(record, ["title", "name", "gap", "text"], `Gap ${index + 1}`);
  return {
    ...record,
    id: id("gap", value, index), title,
    description: first(record, ["description", "detail", "summary", "text"], title),
    category: categoryName(record.category ?? record.sourceCategory ?? record.section) ?? fallback,
    evidence: first(record, ["evidence", "source", "observation"]),
    transcriptSource: first(record, ["transcriptSource", "transcript", "timestamp"]) || strings(record.transcriptSourceIds)[0] || undefined,
    severity: priority(record.severity ?? record.priority),
    confidence: confidenceScore(record.confidence),
    state: reviewState(record.state ?? record.reviewState ?? record.status),
    sourceQuestionId: first(record, ["sourceQuestionId", "questionId"]) || undefined,
    sourceQuestionCode: first(record, ["sourceQuestionCode", "questionCode", "code"]) || undefined,
    sourceQuestionTitle: first(record, ["sourceQuestionTitle", "questionTitle"]) || undefined,
    sourceScore: number(record.sourceScore ?? record.score),
    architectureLayer: first(record, ["architectureLayer", "layer"]) as DraftGap["architectureLayer"] || undefined,
    architectureElementId: first(record, ["architectureElementId", "systemId", "componentId"]) || undefined,
    architectureElementName: first(record, ["architectureElementName", "systemName", "componentName"]) || undefined,
    architectureMappingId: first(record, ["architectureMappingId", "mappingId"]) || undefined,
  } as DraftGap;
};
const recommendation = (value: unknown, index: number, fallback: CategoryName): DraftRecommendation | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { text: value } : null;
  if (!record) return null;
  const recommendationText = first(record, ["text", "recommendation", "title", "description"]);
  if (!recommendationText) return null;
  return {
    ...record,
    id: id("recommendation", value, index), text: recommendationText,
    category: categoryName(record.category ?? record.relatedCategory ?? record.section) ?? fallback,
    rationale: first(record, ["rationale", "reason", "description", "evidence"]),
    priority: priority(record.priority),
    confidence: confidenceScore(record.confidence),
    state: reviewState(record.state ?? record.reviewState ?? record.status),
    architectureMappingId: first(record, ["architectureMappingId", "mappingId"]) || undefined,
  } as DraftRecommendation;
};
const roadmap = (value: unknown, index: number, fallback: CategoryName): RoadmapCandidate | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { initiative: value } : null;
  if (!record) return null;
  const initiative = first(record, ["initiative", "initiativeName", "title", "name", "text"]);
  if (!initiative) return null;
  const horizonText = first(record, ["horizon", "phase", "timeHorizon"]).toLowerCase();
  const horizon: RoadmapCandidate["horizon"] = horizonText.includes("365") || horizonText.includes("12 month")
    ? "365 Days" : horizonText.includes("180") || horizonText.includes("6 month")
      ? "180 Days" : horizonText.includes("90") || horizonText.includes("3 month") ? "90 Days" : "30 Days";
  const statusText = first(record, ["status"]).toLowerCase();
  const status: RoadmapCandidate["status"] = statusText.includes("complete") ? "Complete" : statusText.includes("progress")
    ? "In Progress" : statusText.includes("ready") ? "Ready" : "Planned";
  return {
    ...record,
    id: id("roadmap", value, index), initiative, horizon,
    category: categoryName(record.category ?? record.relatedCategory ?? record.section) ?? fallback,
    priority: priority(record.priority), status,
    evidenceSource: first(record, ["evidenceSource", "evidence", "source"]) || undefined,
    confidence: confidenceScore(record.confidence),
    state: reviewState(record.state ?? record.reviewState ?? record.status),
    architectureMappingId: first(record, ["architectureMappingId", "mappingId"]) || undefined,
  } as RoadmapCandidate;
};

const assessment = (value: unknown, index: number): Assessment | null => {
  if (!isObject(value)) return null;
  const now = new Date().toISOString();
  const sector = compatibleSector(value.sector ?? value.industry ?? value.segment);
  const normalizedCategories = categoryInputs(value)
    .map((input, categoryIndex) => category(input.value, categoryIndex, sector, input.hint))
    .filter((item): item is AssessmentCategory => Boolean(item));
  const fallbackCategory = normalizedCategories[0]?.name ?? "Operational Excellence";
  const createdAt = date(value.createdAt ?? value.created ?? value.date, now);
  const modeText = first(value, ["mode", "assessmentMode"]).toLowerCase();
  const legacyReview = isObject(value.findingsReview) ? value.findingsReview : {};
  const offerText = first(value, ["offerStatus", "status"]).toLowerCase();
  return {
    ...value,
    id: id("assessment", value, index), engagementType: "Maturity Assessment", sector,
    region: first(value, ["region", "geography", "area"], "Not specified"),
    country: first(value, ["country", "nation"], "Not specified"),
    clientName: first(value, ["clientName", "customerName", "client", "customer"], "Untitled client"),
    siteName: first(value, ["siteName", "site", "location", "facility"], "Primary site"),
    workshopDate: date(value.workshopDate ?? value.assessmentDate ?? value.date, createdAt.slice(0, 10)),
    consultantName: first(value, ["consultantName", "consultant", "owner", "facilitatorName"], "Unassigned consultant"),
    notes: first(value, ["notes", "comments", "summary"]),
    status: engagementStatus(value.status),
    reportStatus: reportStatus(value.reportStatus),
    offerStatus: offerText.includes("translat") || offerText.includes("opportun") ? "Translated" : offerText.includes("submit") || offerText.includes("offer") ? "Submitted" : "Not Started",
    mode: modeText.includes("cpg") && sector === "CPG" ? "CPG Framework Assessment" : modeText.includes("full") ? "Full Assessment" : "Focused Assessment",
    sectorFocus: normalizeSectorFocus(sector, sectorFocusValue(value)) || undefined,
    cpgSegment: first(value, ["cpgSegment"]) || (sector === "CPG" ? "CPG" : undefined),
    cpgSubSegment: sector === "CPG"
      ? normalizeSectorFocus(sector, sectorFocusValue(value)) || undefined
      : undefined,
    categories: normalizedCategories,
    transcriptSegmentIds: strings(value.transcriptSegmentIds ?? value.transcriptIds),
    architectureProfileId: first(value, ["architectureProfileId", "clientArchitectureProfileId"]) || undefined,
    referenceArchitectureId: first(value, ["referenceArchitectureId"]) || undefined,
    architectureMappingIds: strings(value.architectureMappingIds ?? value.mappingIds),
    commercialRecordId: first(value, ["commercialRecordId"]) || undefined,
    findingsReviewComplete: bool(value.findingsReviewComplete ?? value.reviewComplete ?? legacyReview.completed),
    gaps: array(value.gaps ?? value.findings ?? legacyReview.gaps).map((item, row) => gap(item, row, fallbackCategory)).filter((item): item is DraftGap => Boolean(item)),
    recommendations: array(value.recommendations ?? legacyReview.recommendations).map((item, row) => recommendation(item, row, fallbackCategory)).filter((item): item is DraftRecommendation => Boolean(item)),
    roadmapCandidates: array(value.roadmapCandidates ?? value.roadmap ?? value.initiatives ?? legacyReview.roadmapCandidates).map((item, row) => roadmap(item, row, fallbackCategory)).filter((item): item is RoadmapCandidate => Boolean(item)),
    createdAt,
    updatedAt: date(value.updatedAt ?? value.modifiedAt ?? value.lastUpdated, createdAt),
  } as Assessment;
};

const agendaTopic = (value: unknown, index: number): WorkshopAgendaTopic | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { title: value } : null;
  if (!record) return null;
  const title = first(record, ["title", "topic", "name", "label"]);
  return title ? { ...record, id: id("topic", value, index), title, notes: first(record, ["notes", "description", "detail"]) } as WorkshopAgendaTopic : null;
};
const brainstorm = (value: unknown, index: number): BrainstormNote | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { text: value } : null;
  if (!record) return null;
  const noteText = first(record, ["text", "note", "title", "description"]);
  if (!noteText) return null;
  const rawTag = first(record, ["tag", "type"]).toLowerCase();
  const tag: BrainstormNote["tag"] = rawTag.includes("pain") ? "Pain point" : rawTag.includes("risk") ? "Risk" : rawTag.includes("question") ? "Question" : rawTag.includes("opportun") ? "Opportunity" : "Idea";
  return { ...record, id: id("brainstorm", value, index), text: noteText, tag, topicId: first(record, ["topicId", "relatedTopicId"]) || undefined, transcriptSegmentId: first(record, ["transcriptSegmentId", "transcriptId"]) || strings(record.linkedTranscriptSegmentIds)[0] || undefined } as BrainstormNote;
};
const customerPriority = (value: unknown, index: number): CustomerPriority | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { title: value } : null;
  if (!record) return null;
  const title = first(record, ["title", "name", "priority", "text"]);
  return title ? { ...record, id: id("priority", value, index), title, description: first(record, ["description", "detail", "notes"]), importance: priority(record.importance ?? record.priority), relatedTopicId: first(record, ["relatedTopicId", "topicId"]) || undefined } as CustomerPriority : null;
};
const currentState = (value: unknown): CurrentStateNotes => {
  const record = isObject(value) ? value : {};
  return {
    ...emptyCurrentState,
    architecture: first(record, ["architecture", "currentArchitecture"]),
    technologyStack: first(record, ["technologyStack", "technology", "techStack"]),
    roadmap: first(record, ["roadmap", "currentRoadmap"]),
    businessObjectives: first(record, ["businessObjectives", "objectives", "businessContext"], typeof value === "string" ? value : ""),
    constraints: first(record, ["constraints", "limitations"]),
    existingInitiatives: first(record, ["existingInitiatives", "initiatives", "currentInitiatives"]),
  };
};
const improvement = (value: unknown, index: number): ImprovementArea | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { title: value, description: value } : null;
  if (!record) return null;
  const title = first(record, ["title", "name", "gap", "text"]);
  return title ? { ...record, id: id("improvement", value, index), title, description: first(record, ["description", "detail", "summary"], title), relatedTopicId: first(record, ["relatedTopicId", "topicId"]) || undefined, businessImpact: first(record, ["businessImpact", "impact"]), urgency: priority(record.urgency ?? record.priority ?? record.severity), evidence: first(record, ["evidence", "observation", "source"]), owner: first(record, ["owner", "stakeholder", "responsible"]), notes: first(record, ["notes", "comments", "context"]), architectureElementId: first(record, ["architectureElementId", "systemId", "componentId"]) || undefined } as ImprovementArea : null;
};
const workshop = (value: unknown, index: number): DiscoveryWorkshopRecord | null => {
  if (!isObject(value)) return null;
  const now = new Date().toISOString();
  const createdAt = date(value.createdAt ?? value.created ?? value.date, now);
  return {
    ...value,
    id: id("workshop", value, index), engagementType: "Discovery Workshop",
    clientName: first(value, ["clientName", "customerName", "client", "customer"], "Untitled client"),
    siteName: first(value, ["siteName", "site", "location", "facility"], "Primary site"),
    sector: compatibleSector(value.sector ?? value.industry ?? value.segment),
    sectorFocus: normalizeSectorFocus(compatibleSector(value.sector ?? value.industry ?? value.segment), sectorFocusValue(value)) || undefined,
    region: first(value, ["region", "geography", "area"], "Not specified"),
    country: first(value, ["country", "nation"], "Not specified"),
    workshopDate: date(value.workshopDate ?? value.date, createdAt.slice(0, 10)),
    facilitatorName: first(value, ["facilitatorName", "facilitator", "consultantName", "consultant", "owner"], "Unassigned facilitator"),
    purpose: first(value, ["purpose", "workshopPurpose", "objective", "description"]),
    status: engagementStatus(value.status), reportStatus: reportStatus(value.reportStatus),
    agenda: array(value.agenda ?? value.agendaTopics ?? value.topics).map(agendaTopic).filter((item): item is WorkshopAgendaTopic => Boolean(item)),
    brainstorming: array(value.brainstorming ?? value.brainstormingNotes ?? value.notes).map(brainstorm).filter((item): item is BrainstormNote => Boolean(item)),
    priorities: array(value.priorities ?? value.customerPriorities).map(customerPriority).filter((item): item is CustomerPriority => Boolean(item)),
    currentState: currentState(value.currentState ?? value.currentStateNotes),
    improvementAreas: array(value.improvementAreas ?? value.gaps ?? value.opportunities).map(improvement).filter((item): item is ImprovementArea => Boolean(item)),
    potentialNextSteps: strings(value.potentialNextSteps ?? value.nextSteps),
    followUpQuestions: strings(value.followUpQuestions ?? value.followUps),
    reportSummary: first(value, ["reportSummary", "summary"]) || undefined,
    transcriptSegmentIds: strings(value.transcriptSegmentIds ?? value.transcriptIds),
    architectureProfileId: first(value, ["architectureProfileId", "clientArchitectureProfileId"]) || undefined,
    referenceArchitectureId: first(value, ["referenceArchitectureId"]) || undefined,
    commercialRecordId: first(value, ["commercialRecordId"]) || undefined,
    createdAt,
    updatedAt: date(value.updatedAt ?? value.modifiedAt ?? value.lastUpdated, createdAt),
  } as DiscoveryWorkshopRecord;
};
const transcript = (value: unknown, index: number): TranscriptSegment | null => {
  const record = isObject(value) ? value : typeof value === "string" ? { text: value } : null;
  if (!record) return null;
  const segmentText = first(record, ["text", "content", "transcript"]);
  return segmentText ? { ...record, id: id("transcript", value, index), text: segmentText, timestamp: first(record, ["timestamp", "time", "createdAt"], "00:00"), speakerLabel: first(record, ["speakerLabel", "speaker"]) || undefined, source: first(record, ["source"]).toLowerCase() === "live" ? "live" : "manual", linkedEngagementId: first(record, ["linkedEngagementId", "engagementId", "assessmentId", "workshopId"], "unlinked"), linkedQuestionId: first(record, ["linkedQuestionId", "questionId"]) || undefined, linkedQuestionCode: first(record, ["linkedQuestionCode", "questionCode"]) || undefined, linkedQuestionTitle: first(record, ["linkedQuestionTitle", "questionTitle"]) || undefined, linkedTopicId: first(record, ["linkedTopicId", "topicId"]) || undefined, linkedArchitectureElementId: first(record, ["linkedArchitectureElementId", "architectureElementId", "systemId"]) || undefined } as TranscriptSegment : null;
};
const dedupe = <T extends { id: string }>(items: T[]) => {
  const ids = new Set<string>();
  return items.filter((item) => !ids.has(item.id) && Boolean(ids.add(item.id)));
};

export const compatibleAssessments = (value: unknown): Assessment[] =>
  dedupe(array(value).map(assessment).filter((item): item is Assessment => Boolean(item)));
export const compatibleWorkshops = (value: unknown): DiscoveryWorkshopRecord[] =>
  dedupe(array(value).map(workshop).filter((item): item is DiscoveryWorkshopRecord => Boolean(item)));
export const compatibleTranscripts = (value: unknown): TranscriptSegment[] =>
  dedupe(array(value).map(transcript).filter((item): item is TranscriptSegment => Boolean(item)));

export const compatibleCpgFramework = (value: unknown): CpgFrameworkConfig => {
  if (!isObject(value) || !Array.isArray(value.subSegments) || !value.subSegments.length) {
    return JSON.parse(JSON.stringify(defaultCpgFramework)) as CpgFrameworkConfig;
  }
  const fallback = defaultCpgFramework.subSegments[0];
  const subSegments = value.subSegments.map((raw, subIndex) => {
    const record = isObject(raw) ? raw : {};
    const fallbackSub = defaultCpgFramework.subSegments[subIndex] ?? fallback;
    const sectionValues = array(record.sections);
    const sections = (sectionValues.length ? sectionValues : fallbackSub.sections).map((rawSection, sectionIndex) => {
      const section = isObject(rawSection) ? rawSection : {};
      const fallbackSection = fallbackSub.sections[sectionIndex] ?? fallbackSub.sections[0];
      const sectionCategory = categoryName(section.name) ?? "Operational Excellence";
      const questions = array(section.questions).map((item, questionIndex) => question(item, questionIndex, "cpg", sectionCategory)).filter((item): item is AssessmentQuestion => Boolean(item));
      return { ...fallbackSection, ...section, id: id("cpg-section", rawSection, sectionIndex), name: first(section, ["name", "title"], String(fallbackSection.name)), description: first(section, ["description"], fallbackSection.description), enabled: typeof section.enabled === "boolean" ? section.enabled : typeof section.selectedByDefault === "boolean" ? section.selectedByDefault : fallbackSection.enabled, questions: questions.length ? questions : fallbackSection.questions };
    });
    return { ...fallbackSub, ...record, id: id("cpg-subsegment", raw, subIndex), name: first(record, ["name", "title"], fallbackSub.name), sections };
  });
  return { ...value, version: number(value.version) ?? 1, subSegments } as CpgFrameworkConfig;
};
