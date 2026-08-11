import type { AssessmentQuestion, CategoryName, CpgFrameworkConfig } from "@/types";

const q = (id: string, text: string, tags: string[], kind: AssessmentQuestion["kind"] = "default"): AssessmentQuestion => ({
  id,
  text,
  tags,
  kind,
  source: "cpg",
  followUpPrompts: ["What evidence supports the current practice?", "What is the next practical improvement?"],
  evidenceHints: ["Governance records", "Operational metrics", "Process examples"],
});

const baseQuestions: Record<CategoryName, AssessmentQuestion[]> = {
  "Operational Excellence": [
    q("cpg-oe-1", "How consistently are production processes standardized and monitored across the site?", ["operations", "standard work", "performance"]),
    q("cpg-oe-2", "How are losses, constraints, and improvement actions prioritized during daily operations?", ["losses", "continuous improvement", "daily management"]),
  ],
  Quality: [
    q("cpg-q-1", "How are quality risks detected, traced, and resolved across production and packaging?", ["quality", "traceability", "risk"]),
    q("cpg-q-2", "How effectively are quality insights connected to process improvement decisions?", ["quality analytics", "decision support"]),
  ],
  "Asset Management": [
    q("cpg-am-1", "How are asset condition, criticality, and maintenance performance used to plan interventions?", ["maintenance", "asset health", "reliability"]),
    q("cpg-am-2", "How well are maintenance, production, and spare-parts data connected?", ["maintenance", "integration", "spares"]),
  ],
  "Change Management": [
    q("cpg-cm-1", "How are teams prepared, supported, and measured during digital or operational change?", ["change", "adoption", "workforce"]),
    q("cpg-cm-2", "How are lessons from pilots translated into repeatable ways of working?", ["scale", "pilots", "adoption"]),
  ],
  "Data Management": [
    q("cpg-dm-1", "How reliable and accessible are the data sets used for operations, quality, and planning?", ["data quality", "availability", "governance"]),
    q("cpg-dm-2", "How clearly are data ownership, definitions, and access responsibilities managed?", ["data governance", "ownership", "access"]),
  ],
  "AI Technologies": [
    q("cpg-ai-1", "How are AI and advanced analytics use cases selected, governed, and measured?", ["AI readiness", "analytics", "use cases"]),
    q("cpg-ai-2", "How prepared are data, skills, and operating processes to sustain AI-enabled decisions?", ["AI readiness", "skills", "data availability"]),
  ],
  Cybersecurity: [
    q("cpg-cyber-1", "How are cybersecurity governance, asset visibility, identity, and access responsibilities managed across the site?", ["cybersecurity", "governance", "identity", "asset visibility"]),
    q("cpg-cyber-2", "How prepared are teams to prevent, respond to, and recover from cyber incidents affecting operations and data?", ["incident response", "backup", "recovery", "awareness"]),
  ],
  "WEF Assessment": [
    q("cpg-wef-1", "How does the site connect transformation priorities to resilience, sustainability, and workforce outcomes?", ["transformation", "resilience", "sustainability"]),
    q("cpg-wef-2", "How are external industry signals used to challenge the site transformation agenda?", ["industry intelligence", "benchmarking", "strategy"]),
  ],
};

const sections = (subSegment: string) =>
  (Object.keys(baseQuestions) as CategoryName[]).map((name) => ({
    id: `cpg-section-${subSegment}-${name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    description: `Configurable ${name.toLowerCase()} prompts for ${subSegment.toLowerCase()} engagements.`,
    enabled: true,
    questions: baseQuestions[name].map((question) => ({
      ...question,
      id: `${question.id}-${subSegment}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      tags: [...(question.tags ?? []), subSegment],
    })),
  }));

export const defaultCpgFramework: CpgFrameworkConfig = {
  version: 2,
  subSegments: [
    "Food & Beverage",
    "Packaging",
    "Personal Care",
    "Household Products",
    "Beverages",
    "Processed Foods",
    "Cold Chain",
    "Consumer Supply Chain",
  ].map((name, index) => ({
    id: `cpg-subsegment-${index + 1}`,
    name,
    sections: sections(name),
  })),
};
