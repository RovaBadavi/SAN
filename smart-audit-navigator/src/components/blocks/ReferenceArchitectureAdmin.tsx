import * as React from "react";
import { CheckCircle2, CopyPlus, Layers3, Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { uid } from "@/lib/utils";
import type { ArchitectureLayer, ReferenceArchitecture } from "@/types";
import { architectureLayers } from "@/types";
import { createReferenceArchitecture, getReferenceArchitectures, saveReferenceArchitecture, setActiveReferenceArchitecture } from "@/services/architectureService";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export default function ReferenceArchitectureAdmin() {
  const [records, setRecords] = React.useState<ReferenceArchitecture[]>(() => getReferenceArchitectures());
  const [selectedId, setSelectedId] = React.useState(() => records[0]?.id ?? "");
  const [draft, setDraft] = React.useState<ReferenceArchitecture | undefined>(() => records[0] ? clone(records[0]) : undefined);
  const [layer, setLayer] = React.useState<ArchitectureLayer>(architectureLayers[0]);
  const [message, setMessage] = React.useState("");

  const refresh = (id?: string) => {
    const next = getReferenceArchitectures();
    const selected = next.find((item) => item.id === (id ?? selectedId)) ?? next[0];
    setRecords(next);
    setSelectedId(selected?.id ?? "");
    setDraft(selected ? clone(selected) : undefined);
  };

  const select = (id: string) => {
    const record = records.find((item) => item.id === id);
    setSelectedId(id);
    setDraft(record ? clone(record) : undefined);
    setMessage("");
  };

  const save = () => {
    if (!draft?.name.trim()) { setMessage("Reference architecture name is required."); return; }
    saveReferenceArchitecture(draft);
    refresh(draft.id);
    setMessage("Reference architecture saved locally.");
  };

  const create = () => {
    const record = createReferenceArchitecture({ name: "New reference architecture", provider: "Custom", description: "Configurable architecture template. Add approved layers, principles, and capabilities." });
    refresh(record.id);
  };

  const duplicate = () => {
    if (!draft) return;
    const copy = createReferenceArchitecture({ ...clone(draft), id: undefined, name: `${draft.name} copy`, version: draft.version ? `${draft.version}.1` : "1.0", active: false });
    refresh(copy.id);
  };

  const selectedLayer = draft?.layers.find((item) => item.name === layer);

  return (
    <Card className="overflow-hidden border-t-2 border-t-cyan-500">
      <CardHeader className="bg-cyan-50/60 pb-3 dark:bg-cyan-950/20"><div className="flex flex-wrap items-center justify-between gap-2"><div><CardTitle className="flex items-center gap-2"><Layers3 className="h-4 w-4 text-cyan-700" />Reference architectures</CardTitle><p className="mt-1 text-xs text-muted-foreground">Configure approved template structure without embedding proprietary architecture content.</p></div><Badge variant="secondary">{records.length} versions</Badge></div></CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"><Select value={selectedId} onChange={(event) => select(event.target.value)}>{records.map((record) => <option key={record.id} value={record.id}>{record.name} · {record.version ?? "unversioned"}{record.active ? " · Active" : ""}</option>)}</Select><Button size="sm" variant="outline" onClick={create}><Plus className="mr-1 h-3.5 w-3.5" />Create</Button><Button size="sm" variant="outline" onClick={duplicate} disabled={!draft}><CopyPlus className="mr-1 h-3.5 w-3.5" />Duplicate</Button></div>
        {draft ? <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4"><div><label className="field-label">Name</label><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></div><div><label className="field-label">Provider</label><Select value={draft.provider} onChange={(event) => setDraft({ ...draft, provider: event.target.value as ReferenceArchitecture["provider"] })}><option>Schneider Electric</option><option>Client</option><option>Custom</option></Select></div><div><label className="field-label">Version</label><Input value={draft.version ?? ""} onChange={(event) => setDraft({ ...draft, version: event.target.value })} /></div><div className="flex items-end"><Button variant={draft.active ? "soft" : "outline"} className="w-full" onClick={() => { setActiveReferenceArchitecture(draft.id); refresh(draft.id); setMessage("Active reference version updated."); }}><CheckCircle2 className="mr-2 h-4 w-4" />{draft.active ? "Active version" : "Mark active"}</Button></div></div>
          <div><label className="field-label">Description</label><Textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="min-h-[72px]" /></div>
          <div><label className="field-label">Architecture principles <span className="font-normal text-muted-foreground">(one per line)</span></label><Textarea value={(draft.principles ?? []).join("\n")} onChange={(event) => setDraft({ ...draft, principles: event.target.value.split("\n").map((item) => item.trim()).filter(Boolean) })} className="min-h-[72px]" /></div>
          <div className="rounded-xl border bg-muted/20 p-4"><div className="grid gap-3 lg:grid-cols-[240px_1fr]"><div><label className="field-label">Layer</label><Select value={layer} onChange={(event) => setLayer(event.target.value as ArchitectureLayer)}>{architectureLayers.map((item) => <option key={item}>{item}</option>)}</Select><p className="mt-2 text-[0.7rem] leading-5 text-muted-foreground">Capabilities remain generic until an administrator enters approved content.</p></div><div><div className="flex items-center justify-between"><label className="field-label mb-0">Capabilities</label><Button size="sm" variant="outline" onClick={() => setDraft({ ...draft, layers: draft.layers.map((item) => item.name === layer ? { ...item, capabilities: [...item.capabilities, { id: uid("reference-capability"), name: "New capability", description: "", layer }] } : item) })}><Plus className="mr-1 h-3.5 w-3.5" />Add capability</Button></div><div className="mt-2 space-y-2">{selectedLayer?.capabilities.length ? selectedLayer.capabilities.map((capability) => <div key={capability.id} className="grid gap-2 rounded-lg border bg-card p-3 md:grid-cols-[1fr_1.6fr_auto]"><Input value={capability.name} onChange={(event) => setDraft({ ...draft, layers: draft.layers.map((item) => item.name === layer ? { ...item, capabilities: item.capabilities.map((candidate) => candidate.id === capability.id ? { ...candidate, name: event.target.value } : candidate) } : item) })} /><Input value={capability.description} onChange={(event) => setDraft({ ...draft, layers: draft.layers.map((item) => item.name === layer ? { ...item, capabilities: item.capabilities.map((candidate) => candidate.id === capability.id ? { ...candidate, description: event.target.value } : candidate) } : item) })} placeholder="Capability description" /><Button size="icon" variant="ghost" onClick={() => setDraft({ ...draft, layers: draft.layers.map((item) => item.name === layer ? { ...item, capabilities: item.capabilities.filter((candidate) => candidate.id !== capability.id) } : item) })}><Trash2 className="h-4 w-4" /></Button></div>) : <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">No capability configured for this layer.</p>}</div></div></div></div>
          <div className="flex flex-wrap items-center gap-2"><Button onClick={save}><Save className="mr-2 h-4 w-4" />Save architecture</Button>{message ? <span className="text-xs text-muted-foreground">{message}</span> : null}</div>
        </> : null}
      </CardContent>
    </Card>
  );
}
