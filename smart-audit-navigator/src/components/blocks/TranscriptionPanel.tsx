import * as React from "react";
import { Bot, ClipboardPlus, FileCheck2, MessageCircleQuestion, Mic, Pause, Play, Save, Square, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { uid } from "@/lib/utils";
import type { TranscriptSegment } from "@/types";
import { deleteTranscript, getTranscriptSegments, saveTranscriptSegments, supportsSpeechRecognition } from "@/services/transcriptionService";
import MeetingTranscript, { type TranscriptQuestionOption } from "./MeetingTranscript";

const formatElapsed = (start: number) => {
  const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

export default function TranscriptionPanel({
  engagementId,
  linkedQuestionId,
  linkedTopicId,
  linkedArchitectureElementId,
  questionOptions = [],
  onAddToNotes,
  onAddObservation,
  onAddEvidence,
  onAddFollowUp,
  onAskAssistant,
  onSegmentsChange,
  onTranscriptChange,
}: {
  engagementId: string;
  linkedQuestionId?: string;
  linkedTopicId?: string;
  linkedArchitectureElementId?: string;
  questionOptions?: TranscriptQuestionOption[];
  onAddToNotes?: (text: string) => void;
  onAddObservation?: (text: string) => void;
  onAddEvidence?: (text: string) => void;
  onAddFollowUp?: (text: string) => void;
  onAskAssistant?: (text: string) => void;
  onSegmentsChange?: (ids: string[]) => void;
  onTranscriptChange?: (segments: TranscriptSegment[]) => void;
}) {
  const [segments, setSegments] = React.useState<TranscriptSegment[]>(() => getTranscriptSegments(engagementId));
  const [manualText, setManualText] = React.useState("");
  const [speaker, setSpeaker] = React.useState("");
  const [selectedText, setSelectedText] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string>();
  const [consent, setConsent] = React.useState(false);
  const [status, setStatus] = React.useState<"idle" | "recording" | "paused">("idle");
  const [message, setMessage] = React.useState("");
  const recognitionRef = React.useRef<any>(null);
  const startedAt = React.useRef(Date.now());
  const statusRef = React.useRef(status);
  const activeLinkRef = React.useRef({ linkedQuestionId, linkedTopicId, linkedArchitectureElementId });
  const speechSupported = supportsSpeechRecognition();

  const getQuestionSource = React.useCallback(
    (questionId?: string) => questionOptions.find((option) => option.id === questionId),
    [questionOptions],
  );

  React.useEffect(() => { statusRef.current = status; }, [status]);
  React.useEffect(() => { activeLinkRef.current = { linkedQuestionId, linkedTopicId, linkedArchitectureElementId }; }, [linkedQuestionId, linkedTopicId, linkedArchitectureElementId]);

  const update = React.useCallback((next: TranscriptSegment[]) => {
    setSegments(next);
    saveTranscriptSegments(engagementId, next);
    onSegmentsChange?.(next.map((segment) => segment.id));
    onTranscriptChange?.(next);
  }, [engagementId, onSegmentsChange, onTranscriptChange]);

  const createRecognition = React.useCallback(() => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) return null;
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event: any) => {
      let interim = "";
      const finals: string[] = [];
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript?.trim();
        if (!text) continue;
        if (result.isFinal) finals.push(text);
        else interim += `${text} `;
      }
      if (interim) setManualText(interim.trim());
      if (finals.length) {
        const links = activeLinkRef.current;
        const questionSource = getQuestionSource(links.linkedQuestionId);
        const nextSegments = finals.map((text) => ({
          id: uid("transcript"),
          text,
          timestamp: formatElapsed(startedAt.current),
          speakerLabel: speaker || undefined,
          source: "live" as const,
          linkedEngagementId: engagementId,
          linkedQuestionId: links.linkedQuestionId,
          linkedQuestionCode: questionSource?.code,
          linkedQuestionTitle: questionSource?.title,
          linkedTopicId: links.linkedTopicId,
          linkedArchitectureElementId: links.linkedArchitectureElementId,
        }));
        setSegments((current) => {
          const next = [...current, ...nextSegments];
          saveTranscriptSegments(engagementId, next);
          onSegmentsChange?.(next.map((segment) => segment.id));
          onTranscriptChange?.(next);
          return next;
        });
        setManualText("");
      }
    };
    recognition.onerror = (event: any) => {
      console.error("Browser speech recognition error", event?.error);
      setMessage("Live recognition paused. Continue with the manual transcript editor or resume when available.");
      setStatus("paused");
    };
    recognition.onend = () => {
      if (statusRef.current === "recording") {
        try { recognition.start(); } catch { /* browser may still be closing */ }
      }
    };
    return recognition;
  }, [engagementId, getQuestionSource, onSegmentsChange, onTranscriptChange, speaker]);

  const start = () => {
    if (!consent) { setMessage("Confirm participant agreement before starting transcription."); return; }
    setMessage("");
    startedAt.current = Date.now();
    if (speechSupported) {
      recognitionRef.current = createRecognition();
      try { recognitionRef.current?.start(); } catch (error) { console.error("Unable to start speech recognition", error); }
    }
    setStatus("recording");
  };

  const pause = () => { statusRef.current = "paused"; recognitionRef.current?.stop?.(); setStatus("paused"); };
  const resume = () => {
    if (!consent) return;
    recognitionRef.current = createRecognition();
    try { recognitionRef.current?.start(); } catch (error) { console.error("Unable to resume speech recognition", error); }
    setStatus("recording");
  };
  const stop = () => { statusRef.current = "idle"; recognitionRef.current?.stop?.(); recognitionRef.current = null; setStatus("idle"); };

  React.useEffect(() => () => { statusRef.current = "idle"; recognitionRef.current?.stop?.(); }, []);

  const addManual = () => {
    if (!manualText.trim()) return;
    const links = activeLinkRef.current;
    const questionSource = getQuestionSource(links.linkedQuestionId);
    const segment: TranscriptSegment = {
      id: uid("transcript"),
      text: manualText.trim(),
      timestamp: formatElapsed(startedAt.current),
      speakerLabel: speaker || undefined,
      source: "manual",
      linkedEngagementId: engagementId,
      linkedQuestionId: links.linkedQuestionId,
      linkedQuestionCode: questionSource?.code,
      linkedQuestionTitle: questionSource?.title,
      linkedTopicId: links.linkedTopicId,
      linkedArchitectureElementId: links.linkedArchitectureElementId,
    };
    update([...segments, segment]);
    setManualText("");
    setSelectedText(segment.text);
    setSelectedId(segment.id);
  };

  const save = () => { saveTranscriptSegments(engagementId, segments); onSegmentsChange?.(segments.map((segment) => segment.id)); onTranscriptChange?.(segments); setMessage("Transcript saved locally."); };
  const clear = () => { update([]); setSelectedText(""); setSelectedId(undefined); deleteTranscript(engagementId); setMessage("Transcript cleared from this browser."); };
  const relink = (segmentId: string, questionId?: string) => {
    const questionSource = getQuestionSource(questionId);
    update(segments.map((segment) => segment.id === segmentId ? {
      ...segment,
      linkedQuestionId: questionId,
      linkedQuestionCode: questionSource?.code,
      linkedQuestionTitle: questionSource?.title,
    } : segment));
  };

  const selected = selectedText.trim() || segments.find((segment) => segment.id === selectedId)?.text || manualText.trim();
  const useSelection = (action?: (text: string) => void) => { if (!selected || !action) return; action(selected); setMessage("Selected transcript text added to the active assessment context."); };

  return (
    <Card className="border-blue-200/80 dark:border-blue-900/70">
      <CardHeader className="bg-blue-50/55 pb-3 dark:bg-blue-950/20">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div><CardTitle className="flex items-center gap-2"><Mic className={`h-4 w-4 text-primary ${status === "recording" ? "recording-pulse" : ""}`} />Meeting transcription</CardTitle><p className="mt-1 text-xs text-muted-foreground">Recording continues while you move between questions. New segments inherit the question active at capture time.</p></div>
          <Badge variant={status === "recording" ? "danger" : status === "paused" ? "warning" : speechSupported ? "success" : "outline"}>{status === "recording" ? "Recording" : status === "paused" ? "Paused" : speechSupported ? "Speech available" : "Manual mode"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <label className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs leading-5"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-700" /><span><strong>Consent reminder:</strong> Confirm all participants agree to meeting transcription.</span></label>
        <div className="flex flex-wrap gap-2">
          {status === "idle" ? <Button size="sm" onClick={start}><Mic className="mr-1.5 h-3.5 w-3.5" />Start transcription</Button> : null}
          {status === "recording" ? <Button size="sm" variant="outline" onClick={pause}><Pause className="mr-1.5 h-3.5 w-3.5" />Pause</Button> : null}
          {status === "paused" ? <Button size="sm" onClick={resume}><Play className="mr-1.5 h-3.5 w-3.5" />Resume</Button> : null}
          {status !== "idle" ? <Button size="sm" variant="outline" onClick={stop}><Square className="mr-1.5 h-3.5 w-3.5" />Stop</Button> : null}
          <Button size="sm" variant="outline" onClick={save}><Save className="mr-1.5 h-3.5 w-3.5" />Save transcript</Button>
          <Button size="sm" variant="ghost" onClick={clear}><Trash2 className="mr-1.5 h-3.5 w-3.5" />Clear transcript</Button>
        </div>

        <div className="grid gap-3 lg:grid-cols-[1fr_250px]">
          <div><label className="field-label">Manual / interim transcript</label><Textarea value={manualText} onChange={(event) => setManualText(event.target.value)} onSelect={(event: React.SyntheticEvent<HTMLTextAreaElement>) => { const target = event.currentTarget; setSelectedText(target.value.slice(target.selectionStart, target.selectionEnd)); }} placeholder={speechSupported ? "Interim speech appears here. You can also type or paste a segment." : "Speech recognition is unavailable in this browser. Type or paste meeting transcript text here."} className="min-h-[110px]" /><Button size="sm" variant="soft" className="mt-2" onClick={addManual}><ClipboardPlus className="mr-1.5 h-3.5 w-3.5" />Add manual segment</Button></div>
          <div><label className="field-label">Optional speaker label</label><Input value={speaker} onChange={(event) => setSpeaker(event.target.value)} placeholder="e.g. Operations Lead" /><p className="mt-2 text-[0.72rem] leading-5 text-muted-foreground">Active source: {questionOptions.find((option) => option.id === linkedQuestionId) ? `${questionOptions.find((option) => option.id === linkedQuestionId)?.code} · ${questionOptions.find((option) => option.id === linkedQuestionId)?.title}` : linkedTopicId ? "Workshop topic" : "Engagement context"}</p></div>
        </div>

        <MeetingTranscript segments={segments} selectedId={selectedId} onSelect={(segment) => { setSelectedId(segment.id); setSelectedText(segment.text); }} questionOptions={questionOptions} onRelink={relink} />

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={!selected || !onAddObservation} onClick={() => useSelection(onAddObservation)}><ClipboardPlus className="mr-1.5 h-3.5 w-3.5" />Add to current state</Button>
          <Button size="sm" variant="outline" disabled={!selected || !onAddToNotes} onClick={() => useSelection(onAddToNotes)}><ClipboardPlus className="mr-1.5 h-3.5 w-3.5" />Add to notes</Button>
          <Button size="sm" variant="outline" disabled={!selected || !onAddEvidence} onClick={() => useSelection(onAddEvidence)}><FileCheck2 className="mr-1.5 h-3.5 w-3.5" />Add as evidence</Button>
          <Button size="sm" variant="outline" disabled={!selected || !onAddFollowUp} onClick={() => useSelection(onAddFollowUp)}><MessageCircleQuestion className="mr-1.5 h-3.5 w-3.5" />Add follow-up</Button>
          <Button size="sm" variant="soft" disabled={!selected || !onAskAssistant} onClick={() => useSelection(onAskAssistant)}><Bot className="mr-1.5 h-3.5 w-3.5" />Ask SAN Assistant</Button>
        </div>
        {message ? <p className="rounded-lg bg-muted/45 px-3 py-2 text-xs text-muted-foreground">{message}</p> : null}
      </CardContent>
    </Card>
  );
}
