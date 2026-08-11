import type { Assessment, CategoryName, Engagement, EngagementStatus, Sector } from "@/types";
import { categories, sectors } from "@/types";
import { getAssessments } from "./assessmentService";
import { getEngagements } from "./engagementService";
import { getCategoryScore, getOverallScore } from "./scoringService";

export function getPortfolioMetrics() {
  const engagements = getEngagements();
  const assessments = getAssessments();
  const clientNames = new Set(engagements.map((item) => item.clientName));
  const engaged = new Set(engagements.filter((item) => item.status !== "Draft").map((item) => item.clientName));
  const offers = assessments.filter((item) => item.offerStatus === "Submitted" || item.offerStatus === "Translated");
  const opportunities = assessments.filter((item) => item.offerStatus === "Translated");

  return {
    clients: clientNames.size,
    engaged: engaged.size,
    assessments: assessments.length,
    offers: offers.length,
    opportunities: opportunities.length,
    engagements,
    assessmentsList: assessments,
  };
}

export function getStatusDistribution(engagements: Engagement[] = getEngagements()) {
  const statuses: EngagementStatus[] = ["Draft", "In Progress", "Report Ready", "Completed", "High Risk"];
  return statuses.map((status) => ({ status, count: engagements.filter((item) => item.status === status).length }));
}

export function getAssessmentsBySector() {
  const assessments = getAssessments();
  return sectors.map((sector) => ({ sector, count: assessments.filter((item) => item.sector === sector).length }));
}

export function getAssessmentsByRegion() {
  const counts = new Map<string, number>();
  getAssessments().forEach((item) => counts.set(item.region, (counts.get(item.region) ?? 0) + 1));
  return [...counts.entries()].map(([region, count]) => ({ region, count })).sort((a, b) => b.count - a.count);
}

export function getAssessmentsByConsultant() {
  const counts = new Map<string, number>();
  getAssessments().forEach((item) => counts.set(item.consultantName, (counts.get(item.consultantName) ?? 0) + 1));
  return [...counts.entries()].map(([consultant, count]) => ({ consultant, count })).sort((a, b) => b.count - a.count);
}

export function getCategoryMaturityAverages(assessments: Assessment[] = getAssessments()) {
  return categories.map((category) => {
    const scores = assessments
      .map((assessment) => assessment.categories.find((item) => item.name === category))
      .filter(Boolean)
      .map((item) => getCategoryScore(item!))
      .filter((score): score is number => score !== null);
    return {
      category,
      score: scores.length ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2)) : null,
    };
  });
}

export function getCommonGapsBySector() {
  return sectors.map((sector) => {
    const assessments = getAssessments().filter((item) => item.sector === sector);
    const lowCategories = categories
      .map((category) => {
        const scores = assessments
          .map((assessment) => assessment.categories.find((item) => item.name === category))
          .filter(Boolean)
          .map((item) => getCategoryScore(item!))
          .filter((score): score is number => score !== null);
        return { category, score: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 5 };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 2);
    return { sector, gaps: lowCategories };
  });
}

export function getMaturityTrend() {
  const assessments = getAssessments()
    .map((assessment) => ({ date: assessment.workshopDate, score: getOverallScore(assessment) }))
    .filter((item): item is { date: string; score: number } => item.score !== null)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return assessments;
}

export function getSectorInternalScore(sector: Sector) {
  const scores = getAssessments()
    .filter((assessment) => assessment.sector === sector)
    .map(getOverallScore)
    .filter((score): score is number => score !== null);
  return scores.length ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2)) : null;
}
