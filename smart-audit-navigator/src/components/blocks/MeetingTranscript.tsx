import { Clock3, Link2, MessageSquareText, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import type { TranscriptSegment } from "@/types";

export interface TranscriptQuestionOption {
  id: string;
  code: string;
  title: string;
  category?: string;
}

export default function MeetingTranscript({
  segments,
  selectedId,
  onSelect,
  questionOptions = [],
  onRelink,
}: {
  segments: TranscriptSegment[];
  selectedId?: string;
  onSelect?: (segment: TranscriptSegment) => void;
  questionOptions?: TranscriptQuestionOption[];
  onRelink?: (segmentId: string, questionId?: string) => void;
}) {
  if (!segments.length) return <div className="rounded-lg border border-dashed p-5 text-center"><MessageSquareText className="mx-auto h-6 w-6 text-primary" /><p className="mt-2 text-sm font-semibold">Transcript is ready for capture</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Live and manual segments will appear here with local timestamps and source links.</p></div>;
  const optionById = new Map(questionOptions.map((option) => [option.id, option]));
  return (
    <div className="compact-scrollbar max-h-[360px] space-y-2 overflow-y-auto pr-1">
      {segments.map((segment) => {
        const linkedQuestion = segment.linkedQuestionId ? optionById.get(segment.linkedQuestionId) : undefined;
        const linkedQuestionCode = linkedQuestion?.code ?? segment.linkedQuestionCode;
        const linkedQuestionTitle = linkedQuestion?.title ?? segment.linkedQuestionTitle;
        return <div key={segment.id} className={`rounded-lg border p-3 transition ${selectedId === segment.id ? "border-primary bg-accent/70" : "bg-card hover:border-primary/30"}`}>
          <button type="button" onClick={() => onSelect?.(segment)} className="w-full text-left">
            <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-[0.72rem] text-muted-foreground"><Clock3 className="h-3.5 w-3.5" />{segment.timestamp}{segment.speakerLabel ? <><UserRound className="ml-2 h-3.5 w-3.5" />{segment.speakerLabel}</> : null}</div><div className="flex items-center gap-1.5"><Badge variant={segment.source === "live" ? "info" : "outline"}>{segment.source}</Badge>{linkedQuestionCode ? <Badge variant="secondary" title={linkedQuestionTitle}><Link2 className="mr-1 h-3 w-3" />{linkedQuestionCode}</Badge> : null}</div></div>
            <p className="mt-2 text-xs leading-5 text-foreground">{segment.text}</p>
          </button>
          {onRelink && questionOptions.length ? <div className="mt-2 grid gap-1.5 border-t pt-2 sm:grid-cols-[110px_1fr] sm:items-center"><label className="text-[0.68rem] font-semibold text-muted-foreground">Question source</label><Select value={segment.linkedQuestionId ?? ""} onChange={(event) => onRelink(segment.id, event.target.value || undefined)} className="h-8 text-[0.72rem]"><option value="">Unlinked engagement context</option>{questionOptions.map((option) => <option key={option.id} value={option.id}>{option.code} · {option.title}</option>)}</Select></div> : null}
        </div>;
      })}
    </div>
  );
}
