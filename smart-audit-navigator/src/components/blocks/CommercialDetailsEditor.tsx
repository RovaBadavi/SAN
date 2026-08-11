import * as React from "react";
import { CircleDollarSign, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatAEDCompact, uid } from "@/lib/utils";
import type { CommercialRecord, CommercialStage, Engagement } from "@/types";
import { deleteCommercialRecord, getCommercialRecordForEngagement, saveCommercialRecord, validateCommercialRecord } from "@/services/commercialService";
import { getEngagementSubSegment } from "@/data/sectorSubSegments";

const stages: CommercialStage[] = ["Submitted", "Transferred", "Translated"];

export default function CommercialDetailsEditor({ engagement, onChange }: { engagement: Engagement; onChange?: (record?: CommercialRecord) => void }) {
  const existing = getCommercialRecordForEngagement(engagement.id);
  const now = new Date().toISOString();
  const [record, setRecord] = React.useState<CommercialRecord>(() => existing ?? {
    id: uid("commercial"),
    clientName: engagement.clientName,
    engagementId: engagement.id,
    sector: engagement.sector,
    subSegment: getEngagementSubSegment(engagement),
    region: engagement.region,
    country: engagement.country,
    consultantName: engagement.engagementType === "Maturity Assessment" ? engagement.consultantName : engagement.facilitatorName,
    offerTitle: "",
    offerValueAED: 0,
    currentStage: "Submitted",
    submittedAt: new Date().toISOString().slice(0, 10),
    notes: "",
    createdAt: now,
    updatedAt: now,
  });
  const [message, setMessage] = React.useState("");

  const save = () => {
    if (!record.offerTitle.trim()) { setMessage("Add an offer title before saving commercial details."); return; }
    const errors = validateCommercialRecord(record);
    if (errors.length) { setMessage(errors.join(" ")); return; }
    try {
      const saved = saveCommercialRecord(record);
      setRecord(saved);
      setMessage(`Commercial details saved · ${formatAEDCompact(saved.offerValueAED)}.`);
      onChange?.(saved);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save commercial details.");
    }
  };

  return <Card className="overflow-hidden border-t-2 border-t-amber-500"><CardHeader className="bg-amber-50/65 pb-3 dark:bg-amber-950/20"><CardTitle className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-amber-700" />Commercial Details</CardTitle></CardHeader><CardContent className="space-y-3 pt-4"><div className="grid gap-3 sm:grid-cols-2"><div className="sm:col-span-2"><label className="field-label">Offer title</label><Input value={record.offerTitle} onChange={(event) => setRecord({ ...record, offerTitle: event.target.value })} /></div><div><label className="field-label">Offer value in AED</label><Input type="number" min="0" value={record.offerValueAED} onChange={(event) => setRecord({ ...record, offerValueAED: Math.max(0, Number(event.target.value)) })} /></div><div><label className="field-label">Commercial stage</label><Select value={record.currentStage} onChange={(event) => {
  const currentStage = event.target.value as CommercialStage;
  setRecord({
    ...record,
    currentStage,
    transferredAt: currentStage === "Submitted" ? undefined : record.transferredAt,
    translatedAt: currentStage === "Translated" ? record.translatedAt : undefined,
  });
}}>{stages.map((stage) => <option key={stage}>{stage}</option>)}</Select></div><div><label className="field-label">Submitted date</label><Input type="date" value={record.submittedAt} onChange={(event) => setRecord({ ...record, submittedAt: event.target.value })} /></div>{record.currentStage !== "Submitted" ? <div><label className="field-label">Transferred date</label><Input type="date" value={record.transferredAt ?? ""} onChange={(event) => setRecord({ ...record, transferredAt: event.target.value })} /></div> : null}{record.currentStage === "Translated" ? <div><label className="field-label">Translated date</label><Input type="date" value={record.translatedAt ?? ""} onChange={(event) => setRecord({ ...record, translatedAt: event.target.value })} /></div> : null}<div className="sm:col-span-2"><label className="field-label">Commercial notes</label><Textarea value={record.notes ?? ""} onChange={(event) => setRecord({ ...record, notes: event.target.value })} /></div></div><div className="flex flex-wrap items-center justify-between gap-2"><p className={`text-xs ${message.includes("saved") ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`}>{message || "Values remain in browser Local Storage and are aggregated without duplicate stage counting."}</p><div className="flex gap-2">{existing ? <Button size="sm" variant="ghost" onClick={() => { deleteCommercialRecord(existing.id); setMessage("Commercial details removed."); onChange?.(undefined); }}><Trash2 className="mr-1 h-3.5 w-3.5" />Remove</Button> : null}<Button size="sm" onClick={save}><Save className="mr-1 h-3.5 w-3.5" />Save commercial details</Button></div></div></CardContent></Card>;
}
