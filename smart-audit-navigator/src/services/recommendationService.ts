import { formatPriorityLabel, uid } from "@/lib/utils";
import type { Assessment, CategoryName, DraftGap, DraftRecommendation, Priority, RoadmapCandidate } from "@/types";
import { getCategoryScore } from "./scoringService";
import { getArchitectureProfile } from "./architectureService";

const guidance: Record<CategoryName, { gap: string; recommendation: string; initiative: string }> = {
  "Operational Excellence": {
    gap: "Operating routines and improvement actions are not yet consistently connected across teams.",
    recommendation: "Standardize a focused daily management and benefit-tracking routine around the highest-value operating losses.",
    initiative: "Launch focused daily management improvement cycle",
  },
  Quality: {
    gap: "Quality insight is not consistently translated into closed-loop prevention and process improvement.",
    recommendation: "Connect quality evidence, root cause, corrective action, and process learning in one review workflow.",
    initiative: "Establish closed-loop quality learning workflow",
  },
  "Asset Management": {
    gap: "Asset risk, condition, and work execution are not consistently joined in planning decisions.",
    recommendation: "Prioritize a critical-asset workflow that links condition, risk, work priority, and maintenance effectiveness.",
    initiative: "Pilot critical-asset decision workflow",
  },
  "Change Management": {
    gap: "Change adoption and benefit ownership are not managed as consistently as technical delivery.",
    recommendation: "Create an adoption plan with named sponsors, impacted roles, behavior measures, and benefit owners.",
    initiative: "Create adoption and benefit realization plan",
  },
  "Data Management": {
    gap: "Data ownership, definitions, quality, and access are not sufficiently consistent for trusted decisions.",
    recommendation: "Define high-value data products with accountable owners, shared definitions, and practical quality measures.",
    initiative: "Set priority data-product governance",
  },
  "AI Technologies": {
    gap: "AI and analytics ideas are not consistently screened for value, readiness, risk, and operational adoption.",
    recommendation: "Introduce a governed use-case intake that compares value, data readiness, risk, workflow change, and ownership.",
    initiative: "Launch governed AI use-case intake",
  },
  Cybersecurity: {
    gap: "Cybersecurity governance, asset visibility, access controls, and recovery practices are not yet consistently integrated with operational risk management.",
    recommendation: "Establish a risk-based cybersecurity improvement plan covering ownership, asset visibility, access governance, awareness, incident response, backup, recovery, and third-party oversight.",
    initiative: "Launch cybersecurity governance and resilience improvement plan",
  },
  "WEF Assessment": {
    gap: "Transformation priorities are not fully connected to resilience, sustainability, workforce, and external industry signals.",
    recommendation: "Add a compact external intelligence and outcome review to portfolio governance and roadmap decisions.",
    initiative: "Add industry and outcome review to governance",
  },
};

function horizonFor(score: number | null) {
  if (score === null || score <= 2) return "30 Days" as const;
  if (score <= 2.7) return "90 Days" as const;
  if (score <= 3.3) return "180 Days" as const;
  return "365 Days" as const;
}

function severityFor(score: number | null, priority: Priority): Priority {
  if (score !== null && score <= 2) return "High";
  return priority === "High" ? "High" : "Medium";
}

export function generateDraftFindings(assessment: Assessment) {
  const gaps: DraftGap[] = [];
  const recommendations: DraftRecommendation[] = [];
  const roadmapCandidates: RoadmapCandidate[] = [];
  const architectureProfile = getArchitectureProfile(assessment.architectureProfileId);

  assessment.categories.forEach((category) => {
    const score = getCategoryScore(category);
    if (score === null || score > 3.5) return;
    const sourceQuestion = category.questions
      .filter((question) => !question.skipped)
      .sort((a, b) => (a.score ?? 6) - (b.score ?? 6))[0];
    const evidence = category.questions
      .filter((question) => !question.skipped && (question.evidence || question.observation || question.notes))
      .map((question) => question.evidence || question.observation || question.notes)
      .filter(Boolean)
      .slice(0, 3)
      .join(" ");
    const confidence = evidence ? Math.min(0.94, 0.68 + evidence.length / 800) : 0.58;
    const content = guidance[category.name];
    const severity = severityFor(score, category.priority);

    gaps.push({
      id: uid("gap"),
      title: `${category.name} improvement gap`,
      description: content.gap,
      category: category.name,
      evidence: evidence || "Assessment score and consultant notes indicate a structured improvement opportunity.",
      transcriptSource: category.questions.some((question) => question.transcriptSegmentIds?.length) ? "Linked meeting transcript" : undefined,
      severity,
      confidence,
      state: "Pending review",
      sourceQuestionId: sourceQuestion?.id,
      sourceQuestionCode: sourceQuestion?.code,
      sourceQuestionTitle: sourceQuestion?.title || sourceQuestion?.text,
      sourceScore: sourceQuestion?.score,
      architectureLayer: sourceQuestion?.architectureTags?.[0],
      architectureElementId: sourceQuestion?.linkedArchitectureElementIds?.[0],
      architectureElementName: architectureProfile?.elements.find((element) => element.id === sourceQuestion?.linkedArchitectureElementIds?.[0])?.name,
    });

    recommendations.push({
      id: uid("recommendation"),
      text: content.recommendation,
      category: category.name,
      rationale: `The category average is ${score.toFixed(1)} and the configured priority is ${formatPriorityLabel(category.priority)}.`,
      priority: severity,
      confidence,
      state: "Pending review",
    });

    roadmapCandidates.push({
      id: uid("roadmap"),
      initiative: content.initiative,
      horizon: horizonFor(score),
      category: category.name,
      priority: severity,
      status: "Planned",
      evidenceSource: evidence ? "Assessment evidence and notes" : "Category maturity score",
      confidence,
      state: "Pending review",
    });
  });

  return { gaps, recommendations, roadmapCandidates };
}

export function ensureDraftFindings(assessment: Assessment): Assessment {
  if (assessment.gaps?.length || assessment.recommendations?.length || assessment.roadmapCandidates?.length) return assessment;
  const drafts = generateDraftFindings(assessment);
  return { ...assessment, ...drafts };
}
