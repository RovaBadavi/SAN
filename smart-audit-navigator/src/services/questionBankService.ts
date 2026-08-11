import type {
  ArchitectureLayer,
  AssessmentQuestion,
  CategoryName,
  QuestionBank,
  RatingValue,
  Sector,
  SubSegmentQuestionBank,
} from "@/types";
import { categories, categoryNumbers, sectors } from "@/types";
import { normalizeSectorFocus } from "@/data/sectorSubSegments";
import { getStored, setStored, storageKeys } from "./storageService";

export const genericScoreCriteria: Record<RatingValue, string> = {
  1: "The capability is mainly understood at an awareness level. Practice is informal, reactive, or dependent on individuals.",
  2: "Basic practices exist, but visibility is inconsistent and processes are not standardized across the relevant scope.",
  3: "A documented and repeatable standard is used across the relevant scope, with clear ownership and routine controls.",
  4: "The capability is measured, integrated, and proactively improved using reliable data, governance, and cross-functional coordination.",
  5: "The capability is optimized, adaptive, and digitally enabled, with continuous learning and demonstrable business outcomes.",
};

const commonPrompts = [
  "How is the current process performed?",
  "How is performance measured?",
  "What systems or data are used?",
  "What recurring issues are observed?",
];

const topicDefinitions: Record<CategoryName, Array<{ title: string; text: string; layers: ArchitectureLayer[] }>> = {
  "Operational Excellence": [
    { title: "Operations Monitoring", text: "How consistently are operating processes monitored, standardized, and improved?", layers: ["Processes and Workflows", "Operational Technology and Edge"] },
    { title: "Execution Management", text: "How are performance losses converted into owned actions and daily execution priorities?", layers: ["Business and Operating Model", "Processes and Workflows"] },
    { title: "People and Capability", text: "How effectively do teams use daily management, skills, and governance to resolve exceptions?", layers: ["Business and Operating Model", "Governance and Ownership"] },
  ],
  Quality: [
    { title: "Quality Governance", text: "How are quality risks governed, detected, traced, and resolved across the operating process?", layers: ["Governance and Ownership", "Processes and Workflows"] },
    { title: "Quality Monitoring", text: "How are quality data and operational signals used to prevent recurrence and improve performance?", layers: ["Data and Information", "Applications and Systems"] },
    { title: "Corrective Actions", text: "How consistently are corrective actions, escalation, and verification practices applied?", layers: ["Processes and Workflows", "Governance and Ownership"] },
  ],
  "Asset Management": [
    { title: "Maintenance Management", text: "How are asset criticality, condition, and failure history used in maintenance planning?", layers: ["Operational Technology and Edge", "Applications and Systems"] },
    { title: "Predictive Maintenance", text: "How effectively are condition data and predictive insight connected to operational risk?", layers: ["Data and Information", "Operational Technology and Edge"] },
    { title: "Asset Strategy", text: "How are reliability outcomes, lifecycle decisions, and investment priorities governed?", layers: ["Business and Operating Model", "Governance and Ownership"] },
  ],
  "Change Management": [
    { title: "Change Readiness", text: "How are impacted teams prepared and supported during operational or digital change?", layers: ["Business and Operating Model", "Governance and Ownership"] },
    { title: "Adoption and Benefits", text: "How are adoption, behavior change, and benefit realization measured?", layers: ["Processes and Workflows", "Data and Information"] },
    { title: "Scale and Sustain", text: "How are successful pilots translated into repeatable and sustainable ways of working?", layers: ["Business and Operating Model", "Applications and Systems"] },
  ],
  "Data Management": [
    { title: "Data Availability", text: "How reliable and accessible are the data sets used in operational decisions?", layers: ["Data and Information", "Applications and Systems"] },
    { title: "Data Governance", text: "How clearly are data definitions, ownership, quality, security, and access governed?", layers: ["Data and Information", "Governance and Ownership", "Cybersecurity and Identity"] },
    { title: "Connected Information", text: "How effectively is data connected across functions, sites, and systems?", layers: ["Integration and APIs", "Data and Information"] },
  ],
  "AI Technologies": [
    { title: "Use Case Governance", text: "How are AI and advanced analytics use cases selected, governed, and measured?", layers: ["Business and Operating Model", "Governance and Ownership"] },
    { title: "AI Readiness", text: "How prepared are data, skills, architecture, and workflows for AI-enabled decisions?", layers: ["Data and Information", "Applications and Systems", "Infrastructure and Cloud"] },
    { title: "Responsible Adoption", text: "How are AI risks, human oversight, cybersecurity, and operating adoption managed?", layers: ["Cybersecurity and Identity", "Governance and Ownership"] },
  ],
  Cybersecurity: [
    { title: "Cybersecurity Governance", text: "How clearly are cybersecurity governance, risk ownership, accountability, and third-party responsibilities defined?", layers: ["Cybersecurity and Identity", "Governance and Ownership"] },
    { title: "Asset and Access Visibility", text: "How effectively are technology and OT assets, identities, access rights, vulnerabilities, and patching governed?", layers: ["Cybersecurity and Identity", "Operational Technology and Edge", "Applications and Systems"] },
    { title: "Incident Response", text: "How prepared are teams to detect, respond to, communicate, and recover from cybersecurity incidents?", layers: ["Cybersecurity and Identity", "Processes and Workflows"] },
    { title: "Resilience and Recovery", text: "How are backup, recovery, business continuity, data protection, and critical service resilience validated?", layers: ["Infrastructure and Cloud", "Data and Information", "Cybersecurity and Identity"] },
  ],
  "WEF Assessment": [
    { title: "Transformation Outcomes", text: "How are transformation priorities connected to resilience, sustainability, and workforce outcomes?", layers: ["Business and Operating Model", "Governance and Ownership"] },
    { title: "External Intelligence", text: "How are Lumina / World Economic Forum signals used to challenge the transformation agenda?", layers: ["Business and Operating Model", "Data and Information"] },
    { title: "Portfolio Value", text: "How consistently is value tracked across the transformation portfolio?", layers: ["Governance and Ownership", "Data and Information"] },
  ],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const stringArray = (value: unknown) => Array.isArray(value)
  ? value.map((item) => String(item ?? "").trim()).filter(Boolean)
  : [];

const titleFromText = (text: string, fallback: string) => {
  const cleaned = text.replace(/^[Qq]\d+[.:\s-]*/, "").trim();
  const firstClause = cleaned.split(/[?.:]/)[0]?.trim();
  if (!firstClause) return fallback;
  return firstClause.split(/\s+/).slice(0, 5).join(" ");
};

export function getQuestionCode(category: CategoryName, order: number) {
  return `${categoryNumbers[category]}.${Math.max(1, order)}`;
}

export function normalizeQuestionDefinition(
  raw: Partial<AssessmentQuestion>,
  category: CategoryName,
  index: number,
  options?: { preserveCode?: boolean; sector?: Sector; subSegment?: string; source?: AssessmentQuestion["source"] },
): AssessmentQuestion {
  const order = index + 1;
  const text = String(raw.text ?? "").trim();
  const prompts = stringArray(raw.assessmentPrompts).length
    ? stringArray(raw.assessmentPrompts)
    : stringArray(raw.followUpPrompts).length
      ? stringArray(raw.followUpPrompts)
      : [...commonPrompts];
  const evidenceHints = stringArray(raw.evidenceHints);
  const tags = stringArray(raw.tags);
  const architectureTags = (Array.isArray(raw.architectureTags) ? raw.architectureTags : []) as ArchitectureLayer[];
  const followUps = stringArray(raw.followUpQuestions).length ? stringArray(raw.followUpQuestions) : stringArray(raw.followUps);
  const scoreCriteria = raw.scoreCriteria && typeof raw.scoreCriteria === "object"
    ? { ...genericScoreCriteria, ...raw.scoreCriteria }
    : { ...genericScoreCriteria };
  const code = options?.preserveCode && raw.code ? raw.code : getQuestionCode(category, order);
  return {
    ...raw,
    id: raw.id || `${options?.sector ?? "sector"}-${options?.subSegment ?? "all"}-${category}-${order}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    code,
    category,
    order,
    title: raw.title?.trim() || titleFromText(text, `${category} question ${order}`),
    text,
    assessmentPrompts: prompts,
    followUpPrompts: prompts,
    scoreCriteria,
    evidenceGuidance: raw.evidenceGuidance?.trim() || evidenceHints.join(" · ") || "Capture records, metrics, system evidence, examples, or interview observations that support the selected rating.",
    evidenceHints: evidenceHints.length ? evidenceHints : ["Process records", "Performance measures", "System or interview evidence"],
    architectureTags,
    linkedArchitectureElementIds: stringArray(raw.linkedArchitectureElementIds),
    tags: tags.length ? tags : [options?.sector ?? "", options?.subSegment ?? "", category].filter(Boolean),
    source: raw.source ?? options?.source ?? "admin",
    kind: raw.kind ?? "default",
    observation: raw.observation ?? "",
    evidence: raw.evidence ?? "",
    notes: raw.notes ?? "",
    followUpQuestions: followUps,
    followUps,
    skipped: Boolean(raw.skipped),
    skipReason: raw.skipReason ?? "",
    transcriptSegmentIds: stringArray(raw.transcriptSegmentIds),
  };
}

const createQuestions = (sector: Sector, category: CategoryName, subSegment?: string): AssessmentQuestion[] =>
  topicDefinitions[category].map((definition, index) => normalizeQuestionDefinition({
    id: `${sector}-${subSegment ?? "sector"}-${category}-${index + 1}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title: definition.title,
    text: definition.text,
    assessmentPrompts: commonPrompts,
    scoreCriteria: genericScoreCriteria,
    evidenceHints: ["Process records", "Performance measures", "Recent examples"],
    evidenceGuidance: "Capture documents, metrics, system views, examples, interview evidence, or transcript snippets that support the rating.",
    architectureTags: definition.layers,
    tags: [sector, ...(subSegment ? [subSegment] : []), category, definition.title],
    source: "default",
    kind: "default",
  }, category, index, { sector, subSegment, source: "default" }));

function normalizeQuestions(raw: unknown, sector: Sector, category: CategoryName, subSegment?: string) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((value, index) => {
      const question = isRecord(value)
        ? value as Partial<AssessmentQuestion>
        : { text: typeof value === "string" ? value : "" };
      const text = question.text?.trim() ?? "";
      if (!text) return null;
      return normalizeQuestionDefinition({ ...question, text }, category, index, {
        sector,
        subSegment,
        source: question.source ?? "admin",
      });
    })
    .filter((question): question is AssessmentQuestion => Boolean(question));
}

export function getDefaultQuestionBank(): QuestionBank {
  return Object.fromEntries(
    sectors.map((sector) => [
      sector,
      Object.fromEntries(categories.map((category) => [category, createQuestions(sector, category)])),
    ]),
  );
}

export function getQuestionBank(): QuestionBank {
  const defaults = getDefaultQuestionBank();
  const stored = getStored<unknown>(storageKeys.questionBank, null);
  if (!stored || !isRecord(stored)) {
    setStored(storageKeys.questionBank, defaults);
    return defaults;
  }

  const record = stored as Record<string, unknown>;
  const bank: QuestionBank = {};
  const legacySectorKeys = ["ENC", "OPG", "EC"];
  const hasLegacySector = legacySectorKeys.some((key) => isRecord(record[key]));

  sectors.forEach((sector) => {
    const aliases = sector === "E&C" ? [...legacySectorKeys, "E&C"] : [sector];
    const sectorRecord = aliases.reduce<Record<string, unknown>>((merged, key) => {
      const candidate = record[key];
      return isRecord(candidate) ? { ...merged, ...candidate } : merged;
    }, {});
    bank[sector] = {};
    categories.forEach((category) => {
      const configured = normalizeQuestions(sectorRecord[category], sector, category);
      bank[sector][category] = configured.length ? configured : defaults[sector][category];
    });
  });

  if (hasLegacySector) setStored(storageKeys.questionBank, bank);
  return bank;
}

export function saveQuestionBank(bank: QuestionBank) {
  setStored(storageKeys.questionBank, bank);
}

export function getSubSegmentQuestionBank(): SubSegmentQuestionBank {
  const raw = getStored<unknown>(storageKeys.subSegmentQuestionBank, {});
  if (!isRecord(raw)) return {};
  const normalized: SubSegmentQuestionBank = {};

  sectors.forEach((sector) => {
    const sectorRaw = isRecord(raw[sector]) ? raw[sector] as Record<string, unknown> : {};
    const byFocus: Record<string, Partial<Record<CategoryName, AssessmentQuestion[]>>> = {};
    Object.entries(sectorRaw).forEach(([focus, focusValue]) => {
      if (!isRecord(focusValue)) return;
      const canonicalFocus = normalizeSectorFocus(sector, focus) ?? focus;
      const byCategory: Partial<Record<CategoryName, AssessmentQuestion[]>> = {};
      categories.forEach((category) => {
        const questions = normalizeQuestions(focusValue[category], sector, category, canonicalFocus);
        if (questions.length) byCategory[category] = questions;
      });
      if (Object.keys(byCategory).length) byFocus[canonicalFocus] = byCategory;
    });
    if (Object.keys(byFocus).length) normalized[sector] = byFocus;
  });

  return normalized;
}

export function saveSubSegmentQuestionBank(bank: SubSegmentQuestionBank) {
  setStored(storageKeys.subSegmentQuestionBank, bank);
}

const prepareForAssessment = (questions: AssessmentQuestion[], category: CategoryName) => questions.map((question, index) => normalizeQuestionDefinition({
  ...question,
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
}, category, index, { preserveCode: true, source: question.source }));

export function getQuestions(sector: Sector, category: CategoryName, subSegment?: string): AssessmentQuestion[] {
  const canonicalFocus = normalizeSectorFocus(sector, subSegment);
  if (canonicalFocus) {
    const focused = getSubSegmentQuestionBank()[sector]?.[canonicalFocus]?.[category];
    if (focused?.length) return prepareForAssessment(focused, category);
  }

  const bank = getQuestionBank();
  const questions = bank[sector]?.[category] ?? createQuestions(sector, category);
  return prepareForAssessment(questions, category);
}

export function saveQuestionCategory(
  sector: Sector,
  category: CategoryName,
  questions: AssessmentQuestion[],
  subSegment?: string,
) {
  const normalized = questions.map((question, index) => normalizeQuestionDefinition(question, category, index, {
    sector,
    subSegment,
    source: question.source ?? "admin",
  }));
  const canonicalFocus = normalizeSectorFocus(sector, subSegment);
  if (canonicalFocus) {
    const bank = getSubSegmentQuestionBank();
    const sectorBank = bank[sector] ?? {};
    const focusBank = sectorBank[canonicalFocus] ?? {};
    focusBank[category] = normalized;
    sectorBank[canonicalFocus] = focusBank;
    bank[sector] = sectorBank;
    saveSubSegmentQuestionBank(bank);
    return;
  }

  const bank = getQuestionBank();
  bank[sector] ??= {};
  bank[sector][category] = normalized;
  saveQuestionBank(bank);
}

export function resetQuestionCategory(sector: Sector, category: CategoryName, subSegment?: string) {
  const canonicalFocus = normalizeSectorFocus(sector, subSegment);
  if (canonicalFocus) {
    const bank = getSubSegmentQuestionBank();
    const sectorBank = bank[sector] ?? {};
    const focusBank = sectorBank[canonicalFocus] ?? {};
    focusBank[category] = createQuestions(sector, category, canonicalFocus);
    sectorBank[canonicalFocus] = focusBank;
    bank[sector] = sectorBank;
    saveSubSegmentQuestionBank(bank);
    return bank;
  }

  const bank = getQuestionBank();
  bank[sector] ??= {};
  bank[sector][category] = createQuestions(sector, category);
  saveQuestionBank(bank);
  return bank;
}
