import { sectorAnalytics } from "@/data/sectorAnalytics";
import { getEngagementSubSegment, sectorSubSegments } from "@/data/sectorSubSegments";
import { formatAEDCompact, formatPriorityLabel } from "@/lib/utils";
import type { Assessment, DiscoveryWorkshopRecord, SearchDocument, Sector } from "@/types";
import { getActionClientList, getConsultantActionCards, getManagerActionCards } from "./actionService";
import { getAssessments } from "./assessmentService";
import { getArchitectureMappings } from "./architectureMappingService";
import { getArchitectureProfiles, getReferenceArchitectures } from "./architectureService";
import { getCommercialRecords } from "./commercialService";
import { getDiscoveryWorkshops } from "./discoveryWorkshopService";
import { getQuestionBank, getSubSegmentQuestionBank } from "./questionBankService";
import { getOverallScore } from "./scoringService";
import { getCpgFrameworkConfig } from "./storageService";
import { getTranscriptSegments } from "./transcriptionService";

const compact = (values: unknown[]) => values.filter((value): value is string => typeof value === "string" && Boolean(value.trim())).join(" ");

const base = (engagement: Assessment | DiscoveryWorkshopRecord, overrides: Partial<SearchDocument>): SearchDocument => {
  const subSegment = getEngagementSubSegment(engagement);
  return {
    id: overrides.id ?? engagement.id,
    title: overrides.title ?? `${engagement.clientName} · ${engagement.siteName}`,
    type: overrides.type ?? (engagement.engagementType === "Maturity Assessment" ? "Assessment" : "Discovery Workshop"),
    route: overrides.route ?? (engagement.engagementType === "Maturity Assessment" ? `#/assessment/${engagement.id}` : `#/discovery-workshop/${engagement.id}`),
    client: engagement.clientName,
    site: engagement.siteName,
    sector: engagement.sector,
    subSegment,
    region: engagement.region,
    country: engagement.country,
    date: engagement.workshopDate,
    section: overrides.section,
    question: overrides.question,
    questionCode: overrides.questionCode,
    source: overrides.source,
    timestamp: overrides.timestamp,
    actionId: overrides.actionId,
    matchLabels: overrides.matchLabels,
    content: overrides.content ?? "",
    tags: [...(overrides.tags ?? []), ...(subSegment ? [subSegment] : [])],
  };
};

function indexAssessment(assessment: Assessment): SearchDocument[] {
  const focus = getEngagementSubSegment(assessment);
  const docs: SearchDocument[] = [
    base(assessment, {
      id: `assessment-${assessment.id}`,
      title: `${assessment.clientName} · ${assessment.siteName} assessment`,
      content: compact([assessment.notes, assessment.mode, assessment.status, assessment.consultantName, focus]),
      tags: [assessment.sector, assessment.mode, assessment.status, assessment.consultantName, focus ?? ""].filter(Boolean),
    }),
    base(assessment, {
      id: `client-${assessment.clientName}-${assessment.siteName}`,
      title: `${assessment.clientName} · ${assessment.siteName}`,
      type: "Client",
      route: "#/clients/engaged",
      content: compact([assessment.clientName, assessment.siteName, assessment.region, assessment.country, assessment.sector, focus]),
      tags: ["client", assessment.sector, assessment.region, assessment.country, focus ?? ""].filter(Boolean),
    }),
  ];

  if (focus) docs.push(base(assessment, {
    id: `focus-${assessment.id}`,
    title: `${focus} · ${assessment.clientName}`,
    type: "Sub-segment",
    source: "Assessment sector focus",
    content: `${focus} ${assessment.sector} ${assessment.clientName} ${assessment.siteName}`,
    tags: ["sector focus", "sub-segment", assessment.sector, focus],
  }));

  assessment.categories.forEach((category) => category.questions.forEach((question) => {
    const code = question.code ?? "";
    const title = question.title || question.text;
    const route = `#/assessment/${assessment.id}?question=${encodeURIComponent(question.id)}`;
    const tags = [category.name, category.priority, formatPriorityLabel(category.priority), code, ...(question.tags ?? []), ...(question.architectureTags ?? [])].filter(Boolean);
    const criteria = Object.entries(question.scoreCriteria ?? {}).map(([value, text]) => `${value} ${text}`).join(" ");
    docs.push(base(assessment, {
      id: `question-${assessment.id}-${question.id}`,
      title: `${code ? `${code} · ` : ""}${title}`,
      type: "Assessment",
      route,
      section: category.name,
      question: title,
      questionCode: code,
      source: "Assessment question",
      content: compact([question.text, ...(question.assessmentPrompts ?? []), criteria, question.evidenceGuidance, ...(question.architectureTags ?? [])]),
      tags,
    }));
    if (question.observation) docs.push(base(assessment, { id: `observation-${question.id}`, title: `${code} · Current-state observation`, type: "Assessment", route, section: category.name, question: title, questionCode: code, source: "Current-state observation", content: question.observation, tags }));
    if (question.notes) docs.push(base(assessment, { id: `note-${question.id}`, title: `${code} · Consultant notes`, type: "Assessment", route, section: category.name, question: title, questionCode: code, source: "Question notes", content: question.notes, tags }));
    if (question.evidence) docs.push(base(assessment, { id: `evidence-${question.id}`, title: `${code} · Assessment evidence`, type: "Evidence", route, section: category.name, question: title, questionCode: code, source: "Assessment evidence", content: question.evidence, tags }));
    (question.followUpQuestions ?? question.followUps ?? []).forEach((followUp, index) => {
      docs.push(base(assessment, {
        id: `followup-${question.id}-${index}`,
        title: `${code} · Follow-up question`,
        type: "Assessment",
        route,
        section: category.name,
        question: title,
        questionCode: code,
        source: "Follow-up question",
        content: followUp,
        tags,
      }));
    });
    if (question.skipped && question.skipReason) docs.push(base(assessment, { id: `skip-${question.id}`, title: `${code} · Skipped question`, type: "Assessment", route, section: category.name, question: title, questionCode: code, source: "Skip reason", content: question.skipReason, tags }));
  }));

  (assessment.gaps ?? []).forEach((gap) => docs.push(base(assessment, {
    id: `gap-${gap.id}`,
    title: gap.title,
    type: "Gap / Improvement Area",
    route: `#/findings-review/${assessment.id}`,
    section: gap.category,
    question: gap.sourceQuestionTitle,
    questionCode: gap.sourceQuestionCode,
    source: "Assessment finding",
    content: compact([gap.description, gap.evidence, formatPriorityLabel(gap.severity), gap.architectureLayer, gap.architectureElementName]),
    tags: [gap.category, gap.severity, formatPriorityLabel(gap.severity), gap.state, gap.sourceQuestionCode ?? "", gap.architectureLayer ?? ""].filter(Boolean),
  })));
  (assessment.recommendations ?? []).forEach((recommendation) => docs.push(base(assessment, { id: `recommendation-${recommendation.id}`, title: recommendation.text, type: "Report", route: `#/results/${assessment.id}`, section: recommendation.category, source: "Recommendation", content: `${recommendation.text} ${recommendation.rationale} ${formatPriorityLabel(recommendation.priority)}`, tags: [recommendation.category, recommendation.priority, formatPriorityLabel(recommendation.priority), recommendation.state] })));
  (assessment.roadmapCandidates ?? []).forEach((item) => docs.push(base(assessment, { id: `roadmap-${item.id}`, title: item.initiative, type: "Roadmap", route: `#/roadmap/${assessment.id}`, section: item.category, source: item.evidenceSource ?? "Roadmap", content: `${item.initiative} ${item.horizon} ${item.status} ${formatPriorityLabel(item.priority)}`, tags: [item.category, item.priority, formatPriorityLabel(item.priority), item.horizon, item.state] })));
  if (assessment.reportStatus !== "Not Started") docs.push(base(assessment, { id: `report-${assessment.id}`, title: `${assessment.clientName} assessment report`, type: "Report", route: `#/report/${assessment.id}`, source: "Assessment report", content: `${assessment.reportStatus} score ${getOverallScore(assessment) ?? "unscored"} ${focus ?? ""}`, tags: [assessment.reportStatus] }));
  return docs;
}

function indexWorkshop(workshop: DiscoveryWorkshopRecord): SearchDocument[] {
  const focus = getEngagementSubSegment(workshop);
  const docs: SearchDocument[] = [base(workshop, { id: `workshop-${workshop.id}`, title: `${workshop.clientName} · ${workshop.siteName} workshop`, content: compact([workshop.purpose, workshop.status, workshop.facilitatorName, workshop.reportSummary, focus]), tags: [workshop.sector, workshop.status, workshop.facilitatorName, focus ?? ""].filter(Boolean) })];
  (workshop.agenda ?? []).forEach((topic) => { if (topic.notes) docs.push(base(workshop, { id: `agenda-${topic.id}`, title: topic.title, section: topic.title, source: "Agenda notes", content: topic.notes, tags: [topic.title] })); });
  (workshop.brainstorming ?? []).forEach((note) => docs.push(base(workshop, { id: `brainstorm-${note.id}`, title: `${note.tag} · workshop note`, source: "Brainstorming note", content: note.text, tags: [note.tag] })));
  (workshop.priorities ?? []).forEach((priority) => docs.push(base(workshop, { id: `priority-${priority.id}`, title: priority.title, source: "Customer priority", content: `${priority.description} ${formatPriorityLabel(priority.importance)}`, tags: ["priority", priority.importance] })));
  Object.entries(workshop.currentState ?? {}).forEach(([section, content]) => { if (content) docs.push(base(workshop, { id: `current-${workshop.id}-${section}`, title: section.replace(/([A-Z])/g, " $1"), section: "Current state", source: "Current-state notes", content, tags: [section, "current state", "architecture"] })); });
  (workshop.improvementAreas ?? []).forEach((area) => docs.push(base(workshop, { id: `improvement-${area.id}`, title: area.title, type: "Gap / Improvement Area", source: "Workshop improvement area", content: compact([area.description, area.businessImpact, area.evidence, area.notes, formatPriorityLabel(area.urgency), area.architectureElementId]), tags: [area.urgency, "improvement area", area.owner] })));
  (workshop.followUpQuestions ?? []).forEach((question, index) => docs.push(base(workshop, { id: `workshop-followup-${workshop.id}-${index}`, title: "Workshop follow-up question", source: "Follow-up question", content: question, tags: ["follow-up"] })));
  if (workshop.reportStatus !== "Not Started") docs.push(base(workshop, { id: `workshop-report-${workshop.id}`, title: `${workshop.clientName} discovery report`, type: "Report", route: `#/discovery-workshop/${workshop.id}/report`, source: "Discovery report", content: compact([workshop.reportSummary, workshop.purpose, focus]), tags: [workshop.reportStatus] }));
  return docs;
}

function indexActions(): SearchDocument[] {
  const seen = new Set<string>();
  const definitions = [...getManagerActionCards(), ...getConsultantActionCards()].filter((definition) => !seen.has(definition.id) && seen.add(definition.id));
  return definitions.flatMap((definition) => {
    const generic: SearchDocument = { id: `action-${definition.id}`, title: definition.title, type: "Action", route: definition.route, actionId: definition.id, matchLabels: [definition.title], source: `${definition.role} action`, content: `${definition.title} ${definition.description} filtered client engagement list`, tags: ["action", definition.role, definition.title] };
    const matches = getActionClientList(definition.id).map(({ engagement, reason, matchLabel, keyGap, priority }) => base(engagement, { id: `action-${definition.id}-${engagement.id}`, title: `${definition.title} · ${engagement.clientName}`, type: "Action", route: definition.route, actionId: definition.id, matchLabels: [matchLabel], source: `${definition.role} action result`, content: compact([definition.title, definition.description, reason, keyGap, formatPriorityLabel(priority)]), tags: ["action", definition.role, matchLabel, priority, keyGap ?? ""].filter(Boolean) }));
    return [generic, ...matches];
  });
}

export function buildSearchIndex(): SearchDocument[] {
  const assessments = getAssessments();
  const workshops = getDiscoveryWorkshops();
  const docs: SearchDocument[] = [...assessments.flatMap(indexAssessment), ...workshops.flatMap(indexWorkshop), ...indexActions()];

  getTranscriptSegments().forEach((segment) => {
    const engagement = assessments.find((item) => item.id === segment.linkedEngagementId) ?? workshops.find((item) => item.id === segment.linkedEngagementId);
    if (!engagement) return;
    const linkedQuestion = engagement.engagementType === "Maturity Assessment" ? engagement.categories.flatMap((category) => category.questions).find((question) => question.id === segment.linkedQuestionId) : undefined;
    const linkedQuestionCode = linkedQuestion?.code ?? segment.linkedQuestionCode;
    const linkedQuestionTitle = linkedQuestion?.title || linkedQuestion?.text || segment.linkedQuestionTitle;
    docs.push(base(engagement, { id: `transcript-${segment.id}`, title: `${linkedQuestionCode ? `${linkedQuestionCode} · ` : ""}${engagement.clientName} transcript`, type: "Transcript", source: segment.source === "live" ? "Live transcript" : "Manual transcript", timestamp: segment.timestamp, question: linkedQuestionTitle, questionCode: linkedQuestionCode, content: segment.text, tags: ["transcript", "transcript theme", linkedQuestionCode ?? "", ...(linkedQuestion?.architectureTags ?? [])].filter(Boolean), matchLabels: ["Transcript theme"] }));
  });

  getArchitectureProfiles().forEach((profile) => {
    docs.push({ id: `architecture-profile-${profile.id}`, title: profile.name, type: "Architecture Profile", route: "#/clients/engaged", client: profile.clientName, site: profile.siteName, sector: profile.sector, region: profile.region, country: profile.country, date: profile.updatedAt, source: "Client architecture profile", content: `${profile.description} ${profile.elements.map((item) => item.name).join(" ")}`, tags: ["architecture profile", "current state", profile.clientName, profile.siteName] });
    profile.elements.forEach((element) => docs.push({ id: `architecture-element-${element.id}`, title: element.name, type: "Architecture Element", route: "#/clients/engaged", client: profile.clientName, site: profile.siteName, sector: profile.sector, region: profile.region, country: profile.country, date: profile.updatedAt, section: element.layer, source: `${profile.name} · ${element.layer}`, content: compact([element.description, element.vendor, element.version, element.owner, element.businessFunction, element.criticality, element.lifecycleState, element.hostingModel, element.regionSite, element.dataHandled, element.interfacesDependencies.join(" "), element.constraints, element.knownRisks, element.notes]), tags: ["architecture element", element.layer, element.criticality, element.lifecycleState, element.viewMode] }));
    profile.connections.forEach((connection) => {
      const sourceElement = profile.elements.find((element) => element.id === connection.sourceElementId);
      const targetElement = profile.elements.find((element) => element.id === connection.targetElementId);
      docs.push({
        id: `architecture-connection-${connection.id}`,
        title: `${sourceElement?.name ?? "Architecture element"} → ${targetElement?.name ?? "Architecture element"}`,
        type: "Architecture Mapping",
        route: "#/clients/engaged",
        client: profile.clientName,
        site: profile.siteName,
        sector: profile.sector,
        region: profile.region,
        country: profile.country,
        date: profile.updatedAt,
        section: "Integration and APIs",
        source: `${profile.name} · Architecture connection`,
        content: compact([sourceElement?.name, targetElement?.name, connection.label, connection.dataFlow, sourceElement?.interfacesDependencies.join(" "), targetElement?.interfacesDependencies.join(" ")]),
        tags: ["architecture connection", "integration", "interface", "dependency", "data flow", sourceElement?.layer ?? "", targetElement?.layer ?? ""].filter(Boolean),
      });
    });
  });

  getReferenceArchitectures().forEach((reference) => {
    reference.layers.forEach((layer) => {
      layer.capabilities.forEach((capability) => {
        docs.push({
          id: `reference-capability-${reference.id}-${capability.id}`,
          title: capability.name,
          type: "Reference Capability",
          route: "#/dashboard?section=sector-frameworks",
          section: layer.name,
          source: `${reference.name} · ${reference.provider}`,
          date: reference.updatedAt,
          content: compact([
            reference.description,
            capability.description,
            ...(capability.principles ?? []),
            ...(reference.principles ?? []),
          ]),
          tags: ["reference architecture", reference.provider, layer.name, ...(capability.principles ?? [])],
        });
      });
    });
  });

  getArchitectureMappings().forEach((mapping) => {
    const assessment = assessments.find((item) => item.id === mapping.assessmentId);
    const profile = getArchitectureProfiles().find((item) => item.id === mapping.clientArchitectureProfileId);
    const element = profile?.elements.find((item) => item.id === mapping.clientElementId);
    const sourceQuestion = assessment?.categories.flatMap((category) => category.questions).find((question) => question.id === mapping.sourceQuestionId || question.code === mapping.sourceQuestionCode);
    const reference = getReferenceArchitectures().find((item) => item.id === mapping.referenceArchitectureId);
    const capability = reference?.layers.flatMap((layer) => layer.capabilities).find((item) => item.id === mapping.referenceCapabilityId);
    docs.push({ id: `architecture-mapping-${mapping.id}`, title: `${element?.name ?? capability?.name ?? "Architecture capability"} · ${mapping.status}`, type: mapping.status === "Gap identified" || mapping.gapDescription ? "Architecture Gap" : "Architecture Mapping", route: `#/findings-review/${mapping.assessmentId}`, client: assessment?.clientName ?? profile?.clientName, site: assessment?.siteName ?? profile?.siteName, sector: assessment?.sector ?? profile?.sector, subSegment: assessment ? getEngagementSubSegment(assessment) : undefined, region: assessment?.region ?? profile?.region, country: assessment?.country ?? profile?.country, date: mapping.updatedAt, section: element?.layer ?? capability?.layer, question: sourceQuestion?.title || sourceQuestion?.text, questionCode: mapping.sourceQuestionCode ?? sourceQuestion?.code, source: `${profile?.name ?? "Architecture profile"} · ${element?.name ?? capability?.name ?? "Capability"}`, content: compact([mapping.status, mapping.evidence, mapping.gapDescription, mapping.businessImpact, mapping.technicalImpact, mapping.cybersecurityImpact, mapping.targetStateDirection, mapping.reviewState, reference?.name, capability?.name, capability?.description, sourceQuestion?.title, sourceQuestion?.text]), tags: ["architecture mapping", "architecture gap", mapping.status, mapping.reviewState, element?.layer ?? capability?.layer ?? "", mapping.sourceQuestionCode ?? sourceQuestion?.code ?? "", reference?.provider ?? ""].filter(Boolean) });
  });

  getCommercialRecords().forEach((record) => docs.push({ id: `commercial-${record.id}`, title: `${record.offerTitle} · ${formatAEDCompact(record.offerValueAED)}`, type: "Commercial Record", route: `#/engagements?commercialStage=${record.currentStage}&sector=${encodeURIComponent(record.sector)}`, client: record.clientName, sector: record.sector, subSegment: record.subSegment, region: record.region, country: record.country, date: record.translatedAt ?? record.transferredAt ?? record.submittedAt, source: `Commercial stage · ${record.currentStage}`, commercialStage: record.currentStage, commercialValueAED: record.offerValueAED, content: compact([record.offerTitle, String(record.offerValueAED), formatAEDCompact(record.offerValueAED), record.currentStage, record.notes, record.consultantName]), tags: ["commercial record", record.currentStage, record.sector, record.subSegment ?? "", "AED", formatAEDCompact(record.offerValueAED)].filter(Boolean) }));

  sectorAnalytics.forEach((analytics) => docs.push({ id: `analytics-${analytics.sector}`, title: `${analytics.sector} sector analytics`, type: "Sector Analytics", route: `#/analytics/${encodeURIComponent(analytics.sector)}`, sector: analytics.sector, content: `${analytics.sector} maturity ${analytics.internalMaturity} ${Object.entries(analytics.categoryScores).map(([name, value]) => `${name} ${value}`).join(" ")}`, tags: [analytics.sector, "sector intelligence", "industry intelligence"] }));
  (Object.entries(sectorSubSegments) as [Sector, string[]][]).forEach(([sector, focuses]) => focuses.forEach((focus) => docs.push({ id: `subsegment-${sector}-${focus}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"), title: `${focus} · ${sector}`, type: "Sub-segment", route: "#/engagements", sector, subSegment: focus, source: "Sector focus configuration", content: `${focus} ${sector} sector focus sub-segment assessments discovery workshops clients analytics`, tags: [sector, focus, "sector focus", "sub-segment"] })));

  const cpg = getCpgFrameworkConfig();
  (cpg?.subSegments ?? []).forEach((subSegment) => {
    (subSegment.sections ?? []).forEach((section) => {
      (section.questions ?? []).forEach((question) => {
        docs.push({
          id: `cpg-${subSegment.id}-${question.id}`,
          title: question.title || question.text,
          type: "CPG Framework",
          route: "#/dashboard",
          sector: "CPG",
          subSegment: subSegment.name,
          section: section.name,
          question: question.title || question.text,
          questionCode: question.code,
          source: `${subSegment.name} framework`,
          content: compact([
            question.text,
            ...(question.assessmentPrompts ?? question.followUpPrompts ?? []),
            ...(question.evidenceHints ?? []),
            ...Object.values(question.scoreCriteria ?? {}),
          ]),
          tags: ["CPG", subSegment.name, section.name, question.code ?? "", ...(question.tags ?? [])].filter(Boolean),
        });
      });
    });
  });

  const bank = getQuestionBank();
  Object.entries(bank).forEach(([sector, byCategory]) => {
    Object.entries(byCategory).forEach(([category, questions]) => {
      (questions ?? []).forEach((question) => {
        docs.push({
          id: `question-bank-${sector}-${question.id}`,
          title: `${question.code ? `${question.code} · ` : ""}${question.title || question.text}`,
          type: "Assessment",
          route: "#/dashboard?section=question-bank",
          sector: sector as SearchDocument["sector"],
          section: category,
          question: question.title || question.text,
          questionCode: question.code,
          source: "Admin question bank",
          content: compact([
            question.text,
            ...(question.assessmentPrompts ?? []),
            question.evidenceGuidance,
            ...Object.values(question.scoreCriteria ?? {}),
            ...(question.architectureTags ?? []),
          ]),
          tags: [sector, category, question.code ?? "", ...(question.tags ?? []), ...(question.architectureTags ?? [])].filter(Boolean),
        });
      });
    });
  });
  const focusedBank = getSubSegmentQuestionBank();
  (Object.entries(focusedBank) as [Sector, NonNullable<(typeof focusedBank)[Sector]>][]).forEach(([sector, byFocus]) => {
    Object.entries(byFocus ?? {}).forEach(([focus, byCategory]) => {
      Object.entries(byCategory ?? {}).forEach(([category, questions]) => {
        (questions ?? []).forEach((question) => {
          docs.push({
            id: `focused-question-${sector}-${focus}-${question.id}`,
            title: `${question.code ? `${question.code} · ` : ""}${question.title || question.text}`,
            type: "Sub-segment",
            route: "#/dashboard?section=question-bank",
            sector,
            subSegment: focus,
            section: category,
            question: question.title || question.text,
            questionCode: question.code,
            source: "Admin focus-specific question bank",
            content: compact([
              question.text,
              focus,
              category,
              ...(question.assessmentPrompts ?? []),
              ...Object.values(question.scoreCriteria ?? {}),
            ]),
            tags: [sector, focus, category, question.code ?? "", "focus-specific questions"].filter(Boolean),
          });
        });
      });
    });
  });

  const unique = new Map<string, SearchDocument>();
  docs.forEach((doc) => unique.set(doc.id, doc));
  return [...unique.values()];
}
