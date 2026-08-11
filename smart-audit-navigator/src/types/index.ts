export type Sector = "MMM" | "Water" | "CPG" | "E&C";
export type Role = "Manager" | "Consultant" | "Admin";
export type CategoryName =
  | "Operational Excellence"
  | "Quality"
  | "Asset Management"
  | "Change Management"
  | "Data Management"
  | "AI Technologies"
  | "Cybersecurity"
  | "WEF Assessment";
export type Priority = "Low" | "Medium" | "High";
export type EngagementStatus = "Draft" | "In Progress" | "Report Ready" | "Completed" | "High Risk";
export type AssessmentMode = "Full Assessment" | "Focused Assessment" | "CPG Framework Assessment";
export type ReviewState = "Accepted" | "Rejected" | "Edited" | "Pending review";
export type MaturityLevel = "Low maturity" | "Medium maturity" | "High maturity";
export type EngagementType = "Maturity Assessment" | "Discovery Workshop";
export type RatingValue = 1 | 2 | 3 | 4 | 5;
export type ActionRole = "Manager" | "Consultant";
export type ActionId =
  | "review-low-maturity-engagements"
  | "prioritize-high-priority-gaps"
  | "review-pending-customer-inputs"
  | "review-offer-conversion"
  | "review-reports-and-handovers"
  | "review-sector-gap"
  | "review-cybersecurity-gaps"
  | "review-architecture-gaps"
  | "review-legacy-critical-systems"
  | "review-repeated-low-scores"
  | "review-urgent-discovery-improvements"
  | "continue-in-progress-engagements"
  | "prepare-upcoming-workshops"
  | "review-transcript-themes"
  | "complete-findings-review"
  | "generate-ready-reports"
  | "follow-up-discovery-opportunities";

export const sectors: Sector[] = ["MMM", "Water", "CPG", "E&C"];
export const categories: CategoryName[] = [
  "Operational Excellence",
  "Quality",
  "Asset Management",
  "Change Management",
  "Data Management",
  "AI Technologies",
  "Cybersecurity",
  "WEF Assessment",
];

export const categoryNumbers: Record<CategoryName, number> = {
  "Operational Excellence": 1,
  Quality: 2,
  "Asset Management": 3,
  "Change Management": 4,
  "Data Management": 5,
  "AI Technologies": 6,
  Cybersecurity: 7,
  "WEF Assessment": 8,
};

export type ArchitectureLayer =
  | "Business and Operating Model"
  | "Processes and Workflows"
  | "Applications and Systems"
  | "Data and Information"
  | "Integration and APIs"
  | "Infrastructure and Cloud"
  | "Operational Technology and Edge"
  | "Cybersecurity and Identity"
  | "Governance and Ownership";

export const architectureLayers: ArchitectureLayer[] = [
  "Business and Operating Model",
  "Processes and Workflows",
  "Applications and Systems",
  "Data and Information",
  "Integration and APIs",
  "Infrastructure and Cloud",
  "Operational Technology and Edge",
  "Cybersecurity and Identity",
  "Governance and Ownership",
];

export type ArchitectureLifecycle = "Strategic" | "Current" | "Legacy" | "Planned" | "Retiring";
export type ArchitectureCriticality = "Low" | "Medium" | "High" | "Mission Critical";
export type ArchitectureViewMode = "Current state" | "Target state";
export type ArchitectureMappingStatus = "Aligned" | "Partially aligned" | "Gap identified" | "Not applicable" | "Requires validation";

export interface TranscriptSegment {
  id: string;
  text: string;
  timestamp: string;
  speakerLabel?: string;
  source: "live" | "manual";
  linkedEngagementId: string;
  linkedQuestionId?: string;
  linkedQuestionCode?: string;
  linkedQuestionTitle?: string;
  linkedTopicId?: string;
  linkedArchitectureElementId?: string;
}

export interface AssessmentQuestion {
  id: string;
  code?: string;
  category?: CategoryName;
  order?: number;
  title?: string;
  text: string;
  assessmentPrompts?: string[];
  scoreCriteria?: Partial<Record<RatingValue, string>>;
  evidenceGuidance?: string;
  architectureTags?: ArchitectureLayer[];
  linkedArchitectureElementIds?: string[];
  source?: "default" | "admin" | "cpg" | "custom";
  kind?: "default" | "optional" | "follow-up";
  score?: number;
  observation?: string;
  evidence?: string;
  notes?: string;
  followUpQuestions?: string[];
  skipped?: boolean;
  skipReason?: string;
  transcriptSegmentIds?: string[];
  /** Legacy aliases retained for non-destructive migration. */
  followUpPrompts?: string[];
  evidenceHints?: string[];
  tags?: string[];
  followUps?: string[];
}

export interface AssessmentCategory {
  id: string;
  name: CategoryName;
  priority: Priority;
  notes?: string;
  reviewScoreOverride?: number;
  reviewEvidenceSummary?: string;
  questions: AssessmentQuestion[];
}

export interface ArchitectureElement {
  id: string;
  name: string;
  layer: ArchitectureLayer;
  description: string;
  vendor?: string;
  version?: string;
  owner: string;
  businessFunction: string;
  criticality: ArchitectureCriticality;
  lifecycleState: ArchitectureLifecycle;
  hostingModel: string;
  regionSite: string;
  dataHandled: string;
  interfacesDependencies: string[];
  constraints: string;
  knownRisks: string;
  notes: string;
  viewMode: ArchitectureViewMode;
}

export interface ArchitectureConnection {
  id: string;
  sourceElementId: string;
  targetElementId: string;
  label?: string;
  dataFlow?: string;
}

export interface ClientArchitectureProfile {
  id: string;
  clientName: string;
  siteName: string;
  sector?: Sector;
  region?: string;
  country?: string;
  name: string;
  description: string;
  elements: ArchitectureElement[];
  connections: ArchitectureConnection[];
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceArchitectureCapability {
  id: string;
  name: string;
  description: string;
  layer: ArchitectureLayer;
  principles?: string[];
}

export interface ReferenceArchitectureLayer {
  id: string;
  name: ArchitectureLayer;
  description: string;
  capabilities: ReferenceArchitectureCapability[];
}

export interface ReferenceArchitecture {
  id: string;
  name: string;
  provider: "Schneider Electric" | "Client" | "Custom";
  version?: string;
  description: string;
  principles?: string[];
  layers: ReferenceArchitectureLayer[];
  active?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ArchitectureMappingRecord {
  id: string;
  assessmentId: string;
  clientArchitectureProfileId: string;
  clientElementId?: string;
  referenceArchitectureId?: string;
  referenceCapabilityId?: string;
  status: ArchitectureMappingStatus;
  evidence: string;
  gapDescription: string;
  businessImpact: string;
  technicalImpact: string;
  cybersecurityImpact: string;
  targetStateDirection: string;
  reviewState: ReviewState;
  sourceQuestionId?: string;
  sourceQuestionCode?: string;
  transcriptSegmentIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DraftGap {
  id: string;
  title: string;
  description: string;
  category: CategoryName;
  evidence: string;
  transcriptSource?: string;
  severity: Priority;
  confidence: number;
  state: ReviewState;
  sourceQuestionId?: string;
  sourceQuestionCode?: string;
  sourceQuestionTitle?: string;
  sourceScore?: number;
  architectureLayer?: ArchitectureLayer;
  architectureElementId?: string;
  architectureElementName?: string;
  architectureMappingId?: string;
}

export interface DraftRecommendation {
  id: string;
  text: string;
  category: CategoryName;
  rationale: string;
  priority: Priority;
  confidence: number;
  state: ReviewState;
  architectureMappingId?: string;
}

export interface RoadmapCandidate {
  id: string;
  initiative: string;
  horizon: "30 Days" | "90 Days" | "180 Days" | "365 Days";
  category: CategoryName;
  priority: Priority;
  status: "Planned" | "Ready" | "In Progress" | "Complete";
  evidenceSource?: string;
  confidence: number;
  state: ReviewState;
  architectureMappingId?: string;
}

export type CommercialStage = "Submitted" | "Transferred" | "Translated";

export interface CommercialRecord {
  id: string;
  clientId?: string;
  clientName: string;
  engagementId?: string;
  sector: Sector;
  subSegment?: string;
  region: string;
  country: string;
  consultantName?: string;
  offerTitle: string;
  offerValueAED: number;
  currentStage: CommercialStage;
  submittedAt: string;
  transferredAt?: string;
  translatedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Assessment {
  id: string;
  engagementType: "Maturity Assessment";
  sector: Sector;
  region: string;
  country: string;
  clientName: string;
  siteName: string;
  workshopDate: string;
  consultantName: string;
  notes?: string;
  status: EngagementStatus;
  reportStatus: "Not Started" | "Draft" | "Ready" | "Handed Over";
  offerStatus?: "Not Started" | "Submitted" | "Translated";
  mode: AssessmentMode;
  sectorFocus?: string;
  cpgSegment?: string;
  cpgSubSegment?: string;
  categories: AssessmentCategory[];
  transcriptSegmentIds: string[];
  architectureProfileId?: string;
  referenceArchitectureId?: string;
  architectureMappingIds?: string[];
  commercialRecordId?: string;
  findingsReviewComplete?: boolean;
  gaps?: DraftGap[];
  recommendations?: DraftRecommendation[];
  roadmapCandidates?: RoadmapCandidate[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkshopAgendaTopic {
  id: string;
  title: string;
  notes: string;
}

export interface BrainstormNote {
  id: string;
  text: string;
  tag: "Idea" | "Pain point" | "Risk" | "Question" | "Opportunity";
  topicId?: string;
  transcriptSegmentId?: string;
}

export interface CustomerPriority {
  id: string;
  title: string;
  description: string;
  importance: Priority;
  relatedTopicId?: string;
}

export interface ImprovementArea {
  id: string;
  title: string;
  description: string;
  relatedTopicId?: string;
  businessImpact: string;
  urgency: Priority;
  evidence: string;
  owner: string;
  notes: string;
  architectureElementId?: string;
}

export interface CurrentStateNotes {
  architecture: string;
  technologyStack: string;
  roadmap: string;
  businessObjectives: string;
  constraints: string;
  existingInitiatives: string;
}

export interface DiscoveryWorkshopRecord {
  id: string;
  engagementType: "Discovery Workshop";
  clientName: string;
  siteName: string;
  sector: Sector;
  sectorFocus?: string;
  region: string;
  country: string;
  workshopDate: string;
  facilitatorName: string;
  purpose: string;
  status: EngagementStatus;
  reportStatus: "Not Started" | "Draft" | "Ready" | "Handed Over";
  agenda: WorkshopAgendaTopic[];
  brainstorming: BrainstormNote[];
  priorities: CustomerPriority[];
  currentState: CurrentStateNotes;
  improvementAreas: ImprovementArea[];
  potentialNextSteps: string[];
  followUpQuestions: string[];
  reportSummary?: string;
  transcriptSegmentIds: string[];
  architectureProfileId?: string;
  referenceArchitectureId?: string;
  commercialRecordId?: string;
  createdAt: string;
  updatedAt: string;
}

export type Engagement = Assessment | DiscoveryWorkshopRecord;

export interface QuestionBank {
  [sector: string]: {
    [category: string]: AssessmentQuestion[];
  };
}

export type SubSegmentQuestionBank = Partial<
  Record<Sector, Record<string, Partial<Record<CategoryName, AssessmentQuestion[]>>>>
>;

export interface CpgFrameworkSection {
  id: string;
  name: CategoryName | string;
  description: string;
  enabled: boolean;
  questions: AssessmentQuestion[];
}

export interface CpgSubSegment {
  id: string;
  name: string;
  sections: CpgFrameworkSection[];
}

export interface CpgFrameworkConfig {
  version: number;
  subSegments: CpgSubSegment[];
}

export type IndustrySourceStatus =
  | "connected"
  | "configured"
  | "unavailable"
  | "requires-configuration"
  | "using-fallback";

export type IndustrySignal = {
  sector: Sector;
  source: "Lumina / World Economic Forum";
  topic: string;
  title: string;
  summary: string;
  relevanceScore: number;
  trendDirection: "Increasing" | "Stable" | "Decreasing";
  updatedAt: string;
  sourceUrl?: string;
};

export type IndustryBenchmarkProfile = {
  sector: Sector;
  sourceStatus: IndustrySourceStatus;
  sourceName: "Lumina / World Economic Forum";
  lastUpdated: string;
  industryMaturityIndex: number;
  transformationReadiness: number;
  adoptionSignal: number;
  resilienceSignal: number;
  sustainabilitySignal: number;
  aiAndDigitalSignal: number;
  signals: IndustrySignal[];
};

export interface SectorAnalyticsRecord {
  sector: Sector;
  internalMaturity: number;
  trend: number[];
  regionScores: Record<string, number>;
  countryScores: Record<string, number>;
  categoryScores: Partial<Record<CategoryName, number>>;
}

export type SearchDocumentType =
  | "Assessment"
  | "Discovery Workshop"
  | "Client"
  | "Sector Analytics"
  | "Report"
  | "Roadmap"
  | "Transcript"
  | "Evidence"
  | "Gap / Improvement Area"
  | "CPG Framework"
  | "Action"
  | "Sub-segment"
  | "Architecture Profile"
  | "Architecture Element"
  | "Reference Capability"
  | "Architecture Gap"
  | "Architecture Mapping"
  | "Commercial Record";

export interface SearchDocument {
  id: string;
  title: string;
  type: SearchDocumentType;
  route: string;
  client?: string;
  site?: string;
  sector?: Sector;
  subSegment?: string;
  actionId?: ActionId;
  matchLabels?: string[];
  region?: string;
  country?: string;
  date?: string;
  section?: string;
  question?: string;
  questionCode?: string;
  source?: string;
  timestamp?: string;
  commercialStage?: CommercialStage;
  commercialValueAED?: number;
  content: string;
  tags: string[];
}

export interface SearchResult extends SearchDocument {
  score: number;
  snippet: string;
  matchedTerms: string[];
}

export interface MapLocation {
  id: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
  sector: Sector;
  subSegments?: string[];
  assessmentCount: number;
  workshopCount: number;
  engagementCount: number;
  averageScore?: number;
  latestDate: string;
  status: EngagementStatus;
  mainRisk?: string;
}
