import { emptyCurrentState } from "@/data/discoveryWorkshopDefaults";
import { uid } from "@/lib/utils";
import type { DiscoveryWorkshopRecord, Sector } from "@/types";
import { getDiscoveryDefaultTopics, getNormalizedDiscoveryWorkshops, setStored, storageKeys } from "./storageService";

export type NewWorkshopInput = {
  clientName: string;
  siteName: string;
  sector: Sector;
  sectorFocus?: string;
  region: string;
  country: string;
  workshopDate: string;
  facilitatorName: string;
  purpose: string;
  architectureProfileId?: string;
  referenceArchitectureId?: string;
};

export function getDiscoveryWorkshops() {
  return getNormalizedDiscoveryWorkshops();
}

export function getDiscoveryWorkshop(id: string) {
  return getDiscoveryWorkshops().find((workshop) => workshop.id === id);
}

export function createDiscoveryWorkshop(input: NewWorkshopInput) {
  const now = new Date().toISOString();
  const workshop: DiscoveryWorkshopRecord = {
    id: uid("workshop"),
    engagementType: "Discovery Workshop",
    ...input,
    status: "Draft",
    reportStatus: "Not Started",
    agenda: getDiscoveryDefaultTopics().map((title) => ({ id: uid("topic"), title, notes: "" })),
    brainstorming: [],
    priorities: [],
    currentState: { ...emptyCurrentState },
    improvementAreas: [],
    potentialNextSteps: [],
    followUpQuestions: [],
    transcriptSegmentIds: [],
    createdAt: now,
    updatedAt: now,
  };
  saveDiscoveryWorkshop(workshop);
  return workshop;
}

export function saveDiscoveryWorkshop(workshop: DiscoveryWorkshopRecord) {
  const workshops = getDiscoveryWorkshops();
  const index = workshops.findIndex((item) => item.id === workshop.id);
  const next = { ...workshop, updatedAt: new Date().toISOString() };
  if (index >= 0) workshops[index] = next;
  else workshops.unshift(next);
  setStored(storageKeys.workshops, workshops);
  return next;
}

export function deleteDiscoveryWorkshop(id: string) {
  setStored(
    storageKeys.workshops,
    getDiscoveryWorkshops().filter((workshop) => workshop.id !== id),
  );
}
