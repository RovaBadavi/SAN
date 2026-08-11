import { uid } from "@/lib/utils";
import type { TranscriptSegment } from "@/types";
import { getNormalizedTranscripts, setStored, storageKeys } from "./storageService";

export function getTranscriptSegments(engagementId?: string) {
  const segments = getNormalizedTranscripts();
  return engagementId ? segments.filter((segment) => segment.linkedEngagementId === engagementId) : segments;
}

export function saveTranscriptSegments(engagementId: string, segments: TranscriptSegment[]) {
  const all = getTranscriptSegments();
  const other = all.filter((segment) => segment.linkedEngagementId !== engagementId);
  setStored(storageKeys.transcripts, [...other, ...segments]);
}

export function addTranscriptSegment(input: Omit<TranscriptSegment, "id">) {
  const segment: TranscriptSegment = { ...input, id: uid("transcript") };
  setStored(storageKeys.transcripts, [...getTranscriptSegments(), segment]);
  return segment;
}

export function deleteTranscript(engagementId: string) {
  setStored(
    storageKeys.transcripts,
    getTranscriptSegments().filter((segment) => segment.linkedEngagementId !== engagementId),
  );
}

export function supportsSpeechRecognition() {
  if (typeof window === "undefined") return false;
  return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}
