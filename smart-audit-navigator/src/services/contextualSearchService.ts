import type { SearchDocument, SearchResult } from "@/types";
import { buildSearchIndex } from "./searchIndexService";

const synonymGroups = [
  ["ai readiness", "artificial intelligence", "machine learning", "advanced analytics", "analytics capability", "digital use cases", "automation maturity", "data availability"],
  ["asset management", "maintenance", "reliability", "asset health", "condition monitoring", "work order"],
  ["operational excellence", "operations", "continuous improvement", "daily management", "performance loss", "standard work"],
  ["quality", "traceability", "nonconformance", "root cause", "corrective action", "quality risk"],
  ["change management", "adoption", "workforce", "behavior change", "stakeholder", "training"],
  ["data management", "data governance", "data quality", "data ownership", "data product", "definitions"],
  ["risk", "high risk", "constraint", "exposure", "resilience"],
  ["roadmap", "initiative", "next step", "plan", "milestone", "transformation"],
  ["customer priority", "business objective", "strategic objective", "value driver"],
  ["pain point", "gap", "improvement area", "issue", "challenge", "constraint"],
  ["low maturity", "low score", "basic maturity", "maturity review", "review low maturity engagements"],
  ["high priority gap", "priority gap", "urgent improvement", "critical gap", "prioritize high priority gaps"],
  ["pending customer input", "missing evidence", "unanswered question", "customer dependency", "waiting for input"],
  ["offer conversion", "submitted offer", "opportunity translation", "commercial follow-up"],
  ["report handover", "report ready", "handover", "executive output"],
  ["upcoming workshop", "workshop preparation", "prepare workshop", "discovery agenda"],
  ["transcript theme", "meeting transcript", "repeated theme", "conversation theme"],
  ["discovery opportunity", "workshop follow-up", "improvement opportunity", "discovery follow-up"],
  ["cybersecurity", "cyber security", "identity access", "security governance", "incident response", "backup recovery", "ot security"],
  ["architecture", "current state architecture", "target state", "system landscape", "technology stack", "reference architecture"],
  ["legacy system", "legacy application", "retiring system", "technical debt", "lifecycle risk"],
  ["architecture gap", "partial alignment", "requires validation", "reference capability", "mapping gap"],
  ["integration", "api", "interface", "data flow", "dependency", "system connection"],
  ["commercial record", "offer value", "pipeline value", "aed", "offer submitted", "offer transferred", "opportunity translated"],
  ["translated opportunities", "opportunities translated", "translated stage", "commercial translation"],
];

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9&]+/g, " ")
    .replace(/\b(ing|ed|es|s)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function termsFor(query: string) {
  const normalized = normalize(query);
  const direct = normalized.split(" ").filter((term) => term.length > 1 || /^\d+$/.test(term));
  const expanded = new Set(direct);
  synonymGroups.forEach((group) => {
    if (group.some((term) => normalized.includes(normalize(term)))) {
      group.forEach((term) => normalize(term).split(" ").forEach((token) => expanded.add(token)));
    }
  });
  return [...expanded];
}


function parseAEDConstraint(query: string) {
  const normalized = query.toLowerCase().replace(/,/g, "");
  const match = normalized.match(/(?:aed\s*)?(\d+(?:\.\d+)?)\s*([mk])?/i);
  if (!match || !normalized.includes("aed")) return undefined;
  const multiplier = match[2]?.toLowerCase() === "m" ? 1_000_000 : match[2]?.toLowerCase() === "k" ? 1_000 : 1;
  const value = Number(match[1]) * multiplier;
  if (!Number.isFinite(value)) return undefined;
  const direction = /\b(above|over|greater|more than|at least|minimum)\b/.test(normalized)
    ? "minimum"
    : /\b(below|under|less than|at most|maximum)\b/.test(normalized)
      ? "maximum"
      : "exact";
  return { value, direction } as const;
}

function snippetFrom(content: string, terms: string[]) {
  if (!content) return "Open source record";
  const lower = normalize(content);
  const firstTerm = terms.find((term) => lower.includes(term));
  const position = firstTerm ? lower.indexOf(firstTerm) : 0;
  const start = Math.max(0, position - 55);
  const end = Math.min(content.length, start + 190);
  return `${start > 0 ? "…" : ""}${content.slice(start, end).trim()}${end < content.length ? "…" : ""}`;
}

export type SearchFilters = {
  client?: string;
  site?: string;
  sector?: string;
  type?: string;
  segment?: string;
  subSegment?: string;
};

export function searchContextually(query: string, filters: SearchFilters = {}, index: SearchDocument[] = buildSearchIndex()): SearchResult[] {
  const terms = termsFor(query);
  const aedConstraint = parseAEDConstraint(query);
  if (!terms.length) return [];

  return index
    .filter((doc) => !filters.client || doc.client?.toLowerCase().includes(filters.client.toLowerCase()))
    .filter((doc) => !filters.site || doc.site?.toLowerCase().includes(filters.site.toLowerCase()))
    .filter((doc) => !filters.sector || doc.sector === filters.sector)
    .filter((doc) => !filters.type || doc.type === filters.type)
    .filter((doc) => !filters.segment || [doc.subSegment, ...doc.tags, doc.content].filter(Boolean).join(" ").toLowerCase().includes(filters.segment.toLowerCase()))
    .filter((doc) => !filters.subSegment || doc.subSegment?.toLowerCase().includes(filters.subSegment.toLowerCase()))
    .filter((doc) => {
      if (!aedConstraint) return true;
      if (typeof doc.commercialValueAED !== "number") return false;
      if (aedConstraint.direction === "minimum") return doc.commercialValueAED >= aedConstraint.value;
      if (aedConstraint.direction === "maximum") return doc.commercialValueAED <= aedConstraint.value;
      return Math.abs(doc.commercialValueAED - aedConstraint.value) <= Math.max(1, aedConstraint.value * 0.05);
    })
    .map((doc) => {
      const title = normalize(doc.title);
      const content = normalize(doc.content);
      const metadata = normalize([doc.client, doc.site, doc.sector, doc.subSegment, doc.region, doc.country, doc.section, doc.question, doc.questionCode, doc.source, doc.actionId, doc.commercialStage, ...(doc.matchLabels ?? []), ...doc.tags].filter(Boolean).join(" "));
      let score = 0;
      const matchedTerms: string[] = [];
      terms.forEach((term) => {
        if (title.includes(term)) {
          score += 8;
          matchedTerms.push(term);
        }
        if (metadata.includes(term)) {
          score += 4;
          matchedTerms.push(term);
        }
        if (content.includes(term)) {
          score += 2;
          matchedTerms.push(term);
        }
      });
      const normalizedQuery = normalize(query);
      if (title.includes(normalizedQuery)) score += 10;
      if (content.includes(normalizedQuery)) score += 5;
      const uniqueMatches = [...new Set(matchedTerms)];
      score += uniqueMatches.length * 0.7;
      return {
        ...doc,
        score,
        matchedTerms: uniqueMatches,
        snippet: snippetFrom(doc.content, uniqueMatches),
      };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime());
}

export function detectRepeatedThemes(index: SearchDocument[] = buildSearchIndex()) {
  const themes = synonymGroups.map((group) => ({
    label: group[0],
    aliases: group,
    documents: index.filter((doc) => {
      const haystack = normalize(`${doc.title} ${doc.content} ${doc.tags.join(" ")}`);
      return group.some((term) => haystack.includes(normalize(term)));
    }),
  }));

  return themes
    .filter((theme) => theme.documents.length > 1)
    .map((theme) => ({
      theme: theme.label,
      count: theme.documents.length,
      clients: [...new Set(theme.documents.map((doc) => doc.client).filter(Boolean))],
      sectors: [...new Set(theme.documents.map((doc) => doc.sector).filter(Boolean))],
      latestDate: theme.documents.map((doc) => doc.date).filter(Boolean).sort().slice(-1)[0],
      documents: theme.documents.slice(0, 5),
    }))
    .sort((a, b) => b.count - a.count);
}
