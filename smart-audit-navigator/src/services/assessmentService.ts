import { priorityMatrix } from "@/data/priorityMatrix";
import type { Assessment, AssessmentMode, AssessmentQuestion, CategoryName, CommercialStage, Sector } from "@/types";
import { uid } from "@/lib/utils";
import { getQuestions, normalizeQuestionDefinition } from "./questionBankService";
import { getNormalizedAssessments, setStored, storageKeys } from "./storageService";
import { createCommercialRecord } from "./commercialService";

export type NewAssessmentInput = {
  sector: Sector;
  region: string;
  country: string;
  clientName: string;
  siteName: string;
  workshopDate: string;
  consultantName: string;
  notes?: string;
  mode: AssessmentMode;
  selectedCategories: CategoryName[];
  sectorFocus?: string;
  cpgSegment?: string;
  cpgSubSegment?: string;
  categoryQuestions?: Partial<Record<CategoryName, AssessmentQuestion[]>>;
  architectureProfileId?: string;
  referenceArchitectureId?: string;
  commercial?: {
    offerTitle: string;
    offerValueAED: number;
    currentStage: CommercialStage;
    submittedAt: string;
    transferredAt?: string;
    translatedAt?: string;
    notes?: string;
  };
};

export function getAssessments() {
  return getNormalizedAssessments();
}

export function getAssessment(id: string) {
  return getAssessments().find((assessment) => assessment.id === id);
}

export function saveAssessment(assessment: Assessment) {
  const assessments = getAssessments();
  const existingIndex = assessments.findIndex((item) => item.id === assessment.id);
  const next = { ...assessment, updatedAt: new Date().toISOString() };
  if (existingIndex >= 0) assessments[existingIndex] = next;
  else assessments.unshift(next);
  setStored(storageKeys.assessments, assessments);
  return next;
}

export function createAssessment(input: NewAssessmentInput) {
  const now = new Date().toISOString();
  let assessment: Assessment = {
    id: uid("assessment"),
    engagementType: "Maturity Assessment",
    sector: input.sector,
    region: input.region,
    country: input.country,
    clientName: input.clientName,
    siteName: input.siteName,
    workshopDate: input.workshopDate,
    consultantName: input.consultantName,
    notes: input.notes,
    status: "Draft",
    reportStatus: "Not Started",
    offerStatus: "Not Started",
    mode: input.mode,
    sectorFocus: input.sectorFocus,
    cpgSegment: input.sector === "CPG" ? "CPG" : input.cpgSegment,
    cpgSubSegment: input.sector === "CPG" ? input.sectorFocus ?? input.cpgSubSegment : input.cpgSubSegment,
    categories: input.selectedCategories.map((name) => ({
      id: uid("category"),
      name,
      priority: priorityMatrix[input.sector][name],
      notes: "",
      questions: (input.categoryQuestions?.[name] ?? getQuestions(input.sector, name, input.sectorFocus)).map((question, index) => normalizeQuestionDefinition({
        ...question,
        id: uid("question"),
        score: undefined,
        observation: "",
        evidence: "",
        notes: "",
        followUpQuestions: [],
        followUps: [],
        skipped: false,
        skipReason: "",
        transcriptSegmentIds: [],
        linkedArchitectureElementIds: [],
      }, name, index, { sector: input.sector, subSegment: input.sectorFocus, source: question.source })),
    })),
    transcriptSegmentIds: [],
    architectureProfileId: input.architectureProfileId,
    referenceArchitectureId: input.referenceArchitectureId,
    architectureMappingIds: [],
    createdAt: now,
    updatedAt: now,
  };

  if (input.commercial?.offerTitle.trim()) {
    const commercial = createCommercialRecord({
      clientName: input.clientName,
      engagementId: assessment.id,
      sector: input.sector,
      subSegment: input.sectorFocus,
      region: input.region,
      country: input.country,
      consultantName: input.consultantName,
      offerTitle: input.commercial.offerTitle.trim(),
      offerValueAED: input.commercial.offerValueAED,
      currentStage: input.commercial.currentStage,
      submittedAt: input.commercial.submittedAt,
      transferredAt: input.commercial.transferredAt,
      translatedAt: input.commercial.translatedAt,
      notes: input.commercial.notes,
    });
    assessment = {
      ...assessment,
      commercialRecordId: commercial.id,
      offerStatus: commercial.currentStage === "Translated" ? "Translated" : "Submitted",
    };
  }

  saveAssessment(assessment);
  return assessment;
}

export function deleteAssessment(id: string) {
  setStored(
    storageKeys.assessments,
    getAssessments().filter((assessment) => assessment.id !== id),
  );
}
