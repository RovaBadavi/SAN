import type { CurrentStateNotes, WorkshopAgendaTopic } from "@/types";

export const defaultAgendaTitles = [
  "Business objectives",
  "Current architecture",
  "Technology stack",
  "Operational pain points",
  "Data and reporting",
  "Roadmap and priorities",
  "Improvement opportunities",
];

export const createDefaultAgenda = (): WorkshopAgendaTopic[] =>
  defaultAgendaTitles.map((title, index) => ({
    id: `agenda-${index + 1}`,
    title,
    notes: "",
  }));

export const emptyCurrentState: CurrentStateNotes = {
  architecture: "",
  technologyStack: "",
  roadmap: "",
  businessObjectives: "",
  constraints: "",
  existingInitiatives: "",
};
