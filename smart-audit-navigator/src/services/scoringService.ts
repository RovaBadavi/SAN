import type { Assessment, AssessmentCategory, MaturityLevel } from "@/types";

export const ratingLabels: Record<number, string> = {
  1: "Awareness",
  2: "Basic",
  3: "Standard",
  4: "Advanced",
  5: "Digital state of the art",
};

export function getRatingLabel(value?: number) {
  return value ? ratingLabels[value] ?? "Unrated" : "Unrated";
}

export function getRatingDisplay(value?: number) {
  return value ? `${value} · ${getRatingLabel(value)}` : "Not scored";
}

export function getMaturityLevel(score: number): MaturityLevel {
  if (score <= 2) return "Low maturity";
  if (score <= 3.5) return "Medium maturity";
  return "High maturity";
}

export function getCategoryScore(category: AssessmentCategory): number | null {
  if (typeof category.reviewScoreOverride === "number") return Number(category.reviewScoreOverride.toFixed(2));
  const scores = category.questions
    .filter((question) => !question.skipped && typeof question.score === "number")
    .map((question) => question.score as number);
  if (!scores.length) return null;
  return Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2));
}

export function getOverallScore(assessment: Assessment): number | null {
  const categoryScores = assessment.categories
    .map(getCategoryScore)
    .filter((score): score is number => score !== null);
  if (!categoryScores.length) return null;
  return Number((categoryScores.reduce((sum, score) => sum + score, 0) / categoryScores.length).toFixed(2));
}

export function getAssessmentProgress(assessment: Assessment): number {
  const questions = assessment.categories.flatMap((category) => category.questions);
  if (!questions.length) return 0;
  const addressed = questions.filter((question) => (question.skipped && Boolean(question.skipReason?.trim())) || typeof question.score === "number").length;
  return Math.round((addressed / questions.length) * 100);
}

export function getScoredQuestionCount(assessment: Assessment) {
  return assessment.categories.flatMap((category) => category.questions).filter((question) => !question.skipped && typeof question.score === "number").length;
}

export function getSkippedQuestions(assessment: Assessment) {
  return assessment.categories.flatMap((category) =>
    category.questions.filter((question) => question.skipped).map((question) => ({ ...question, category: category.name })),
  );
}
