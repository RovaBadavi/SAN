import * as React from "react";
import { Brain, Boxes, CheckCircle2, ChevronRight, Compass, FileText, Lightbulb, ListChecks, MessageSquareText, Plus, Save, Settings2, Trash2, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { navigate } from "@/lib/navigation";
import { priorityOptions, uid } from "@/lib/utils";
import type { BrainstormNote, DiscoveryWorkshopRecord, EngagementStatus, ImprovementArea, Priority, Sector } from "@/types";
import { sectors } from "@/types";
import { getSectorFocusOptions, normalizeSectorFocus } from "@/data/sectorSubSegments";
import { createDiscoveryWorkshop, getDiscoveryWorkshop, saveDiscoveryWorkshop } from "@/services/discoveryWorkshopService";
import { getArchitectureProfile, getReferenceArchitectures } from "@/services/architectureService";
import DiscoveryAssistant from "./DiscoveryAssistant";
import TranscriptionPanel from "./TranscriptionPanel";
import ClientArchitectureProfile from "./ClientArchitectureProfile";
import { NotFound, PageHeader, PriorityBadge, StatusBadge } from "./shared";

const regions = ["Middle East & Africa", "Europe", "North America", "Asia Pacific"];
const statuses: EngagementStatus[] = ["Draft", "In Progress", "Report Ready", "Completed", "High Risk"];
const currentStateLabels: Record<keyof DiscoveryWorkshopRecord["currentState"], string> = {
  architecture: "Architecture",
  technologyStack: "Technology stack",
  roadmap: "Roadmap",
  businessObjectives: "Business objectives",
  constraints: "Constraints",
  existingInitiatives: "Existing initiatives",
};

export default function DiscoveryWorkshopEditor({ id, newMode = false }: { id?: string; newMode?: boolean }) {
  const existing = id ? getDiscoveryWorkshop(id) : undefined;
  const [activeTab, setActiveTab] = React.useState("setup");
  const [message, setMessage] = React.useState("");
  const [assistantPrompt, setAssistantPrompt] = React.useState<string>();
  const [setup, setSetup] = React.useState({
    clientName: "",
    siteName: "",
    sector: "CPG" as Sector,
    sectorFocus: "",
    region: "Middle East & Africa",
    country: "",
    workshopDate: new Date().toISOString().slice(0, 10),
    facilitatorName: "",
    purpose: "",
    architectureProfileId: undefined as string | undefined,
    referenceArchitectureId: "",
  });
  const [workshop, setWorkshop] = React.useState<DiscoveryWorkshopRecord | undefined>(existing ? JSON.parse(JSON.stringify(existing)) : undefined);

  if (!newMode && id && !existing && !workshop) return <NotFound title="Discovery Workshop not found" />;

  const startWorkshop = () => {
    if (!setup.clientName.trim() || !setup.siteName.trim() || !setup.country.trim() || !setup.facilitatorName.trim() || !setup.purpose.trim()) {
      setMessage("Complete client, site, country, facilitator, and workshop purpose before starting.");
      return;
    }
    const created = createDiscoveryWorkshop({ ...setup, sectorFocus: normalizeSectorFocus(setup.sector, setup.sectorFocus) });
    navigate(`#/discovery-workshop/${created.id}`);
  };

  if (newMode && !workshop) {
    return (
      <div className="page-shell">
        <PageHeader kicker="Discovery Workshop" title="Set up a new workshop" description="Create a lightweight engagement for agenda-led discovery, transcript capture, priorities, current-state context, and improvement-area identification." back={{ label: "Discovery Workshop", route: "#/discovery-workshop" }} />
        <Card className="mx-auto max-w-5xl">
          <CardHeader><CardTitle>Workshop setup</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><label className="field-label">Client name</label><Input value={setup.clientName} onChange={(event) => setSetup({ ...setup, clientName: event.target.value })} /></div>
            <div><label className="field-label">Site name</label><Input value={setup.siteName} onChange={(event) => setSetup({ ...setup, siteName: event.target.value })} /></div>
            <div><label className="field-label">Sector</label><Select value={setup.sector} onChange={(event) => { const sector = event.target.value as Sector; setSetup({ ...setup, sector, sectorFocus: "" }); }}>{sectors.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
            <div><label className="field-label">Sector Focus / Sub-segment <span className="font-normal text-muted-foreground">(optional)</span></label><Select value={setup.sectorFocus} onChange={(event) => setSetup({ ...setup, sectorFocus: event.target.value })}><option value="">No specific sector focus</option>{getSectorFocusOptions(setup.sector).map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
            <div><label className="field-label">Region</label><Select value={setup.region} onChange={(event) => setSetup({ ...setup, region: event.target.value })}>{regions.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
            <div><label className="field-label">Country</label><Input value={setup.country} onChange={(event) => setSetup({ ...setup, country: event.target.value })} /></div>
            <div><label className="field-label">Workshop date</label><Input type="date" value={setup.workshopDate} onChange={(event) => setSetup({ ...setup, workshopDate: event.target.value })} /></div>
            <div className="sm:col-span-2"><label className="field-label">Facilitator name</label><Input value={setup.facilitatorName} onChange={(event) => setSetup({ ...setup, facilitatorName: event.target.value })} /></div>
            <div className="sm:col-span-2"><label className="field-label">Workshop purpose</label><Textarea value={setup.purpose} onChange={(event) => setSetup({ ...setup, purpose: event.target.value })} placeholder="What should this conversation clarify, prioritize, or prepare?" /></div>
            <div className="sm:col-span-2"><ClientArchitectureProfile compact profileId={setup.architectureProfileId} referenceArchitectureId={setup.referenceArchitectureId || undefined} clientName={setup.clientName} siteName={setup.siteName} sector={setup.sector} region={setup.region} country={setup.country} onProfileIdChange={(architectureProfileId) => setSetup({ ...setup, architectureProfileId })} /></div>
            <div className="sm:col-span-2"><label className="field-label">Reference architecture <span className="font-normal text-muted-foreground">(optional)</span></label><Select value={setup.referenceArchitectureId} onChange={(event) => setSetup({ ...setup, referenceArchitectureId: event.target.value })}><option value="">No reference architecture</option>{getReferenceArchitectures().map((reference) => <option key={reference.id} value={reference.id}>{reference.provider} · {reference.name}{reference.version ? ` · ${reference.version}` : ""}</option>)}</Select></div>
            {message ? <p className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">{message}</p> : null}
            <div className="sm:col-span-2 flex justify-end"><Button onClick={startWorkshop}><Compass className="mr-2 h-4 w-4" />Start Discovery Workshop</Button></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!workshop) return null;

  const save = (next = workshop) => {
    const saved = saveDiscoveryWorkshop(next);
    setWorkshop(saved);
    setMessage("Workshop saved locally.");
  };

  const update = (patch: Partial<DiscoveryWorkshopRecord>) => {
    setWorkshop((current) => current ? { ...current, ...patch } : current);
    setMessage("");
  };

  const appendBrainstorm = (text: string, tag: BrainstormNote["tag"] = "Idea") => {
    if (!text.trim()) return;
    update({ brainstorming: [...workshop.brainstorming, { id: uid("brainstorm"), text: text.trim(), tag }] });
  };
  const appendImprovement = (text: string) => {
    if (!text.trim()) return;
    update({ improvementAreas: [...workshop.improvementAreas, { id: uid("improvement"), title: text.split(/[.!?]/)[0].slice(0, 80) || "Improvement area", description: text, businessImpact: "To be confirmed with the customer", urgency: "Medium", evidence: "", owner: "", notes: "" }] });
  };
  const appendFollowUp = (text: string) => {
    if (!text.trim()) return;
    update({ followUpQuestions: [...workshop.followUpQuestions, text.trim()] });
  };

  const tabItems = [
    { id: "setup", label: "Setup", icon: Settings2 },
    { id: "agenda", label: "Agenda", icon: ListChecks },
    { id: "brainstorm", label: "Brainstorm", icon: Brain },
    { id: "priorities", label: "Priorities", icon: UsersRound },
    { id: "current", label: "Current state", icon: Compass },
    { id: "architecture", label: "Architecture", icon: Boxes },
    { id: "improvements", label: "Improvements", icon: Lightbulb },
    { id: "next", label: "Next steps", icon: CheckCircle2 },
    { id: "transcript", label: "Transcript", icon: MessageSquareText },
  ];

  return (
    <div className="page-shell">
      <PageHeader kicker="Discovery Workshop" title={`${workshop.clientName} · ${workshop.siteName}`} description={`${workshop.sector}${workshop.sectorFocus ? ` · ${workshop.sectorFocus}` : ""} · ${workshop.region} · ${workshop.country}`} back={{ label: "Discovery Workshop", route: "#/discovery-workshop" }} actions={<><Button variant="outline" onClick={() => navigate(`#/discovery-workshop/${workshop.id}/report`)}><FileText className="mr-2 h-4 w-4" />Short report</Button><Button onClick={() => save()}><Save className="mr-2 h-4 w-4" />Save workshop</Button></>} />
      <div className="mb-4 flex flex-wrap items-center gap-2"><StatusBadge status={workshop.status} /><Badge variant="secondary">{workshop.improvementAreas.length} improvement areas</Badge><Badge variant="outline">{workshop.priorities.length} priorities</Badge><Badge variant="outline">{workshop.transcriptSegmentIds.length} transcript segments</Badge>{message ? <span className="text-xs text-emerald-700 dark:text-emerald-300">{message}</span> : null}</div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full justify-start">{tabItems.map((tab) => <TabsTrigger key={tab.id} value={tab.id}><tab.icon className="mr-1.5 inline h-3.5 w-3.5" />{tab.label}</TabsTrigger>)}</TabsList>
      </Tabs>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0">
          {activeTab === "setup" ? <SetupSection workshop={workshop} update={update} /> : null}
          {activeTab === "agenda" ? <AgendaSection workshop={workshop} update={update} /> : null}
          {activeTab === "brainstorm" ? <BrainstormSection workshop={workshop} update={update} /> : null}
          {activeTab === "priorities" ? <PrioritiesSection workshop={workshop} update={update} /> : null}
          {activeTab === "current" ? <CurrentStateSection workshop={workshop} update={update} /> : null}
          {activeTab === "architecture" ? <ArchitectureWorkshopSection workshop={workshop} update={update} /> : null}
          {activeTab === "improvements" ? <ImprovementSection workshop={workshop} update={update} /> : null}
          {activeTab === "next" ? <NextStepsSection workshop={workshop} update={update} /> : null}
          {activeTab === "transcript" ? <TranscriptionPanel engagementId={workshop.id} onAddToNotes={(text) => appendBrainstorm(text, "Idea")} onAddEvidence={(text) => appendImprovement(`Transcript evidence: ${text}`)} onAddFollowUp={appendFollowUp} onAskAssistant={(text) => setAssistantPrompt(`Extract themes from transcript: ${text}`)} onSegmentsChange={(ids) => update({ transcriptSegmentIds: ids })} /> : null}
        </div>
        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader className="pb-3"><CardTitle>Workshop pulse</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[
                ["Agenda notes", workshop.agenda.filter((item) => item.notes).length, workshop.agenda.length],
                ["Customer priorities", workshop.priorities.length, Math.max(3, workshop.priorities.length)],
                ["Improvement areas", workshop.improvementAreas.length, Math.max(3, workshop.improvementAreas.length)],
                ["Follow-up questions", workshop.followUpQuestions.length, Math.max(3, workshop.followUpQuestions.length)],
              ].map(([label, value, total]) => <div key={String(label)}><div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="font-semibold">{value}</span></div><div className="h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (Number(value) / Number(total)) * 100)}%` }} /></div></div>)}
              <button type="button" onClick={() => setActiveTab("improvements")} className="flex w-full items-center justify-between rounded-lg bg-accent/60 p-3 text-left text-xs font-semibold text-primary">Review improvement areas <ChevronRight className="h-4 w-4" /></button>
            </CardContent>
          </Card>
          <DiscoveryAssistant workshop={workshop} initialPrompt={assistantPrompt} onAddBrainstorm={(text) => appendBrainstorm(text, "Idea")} onAddImprovement={appendImprovement} onAddFollowUp={appendFollowUp} onAddReportSummary={(text) => update({ reportSummary: text })} />
        </aside>
      </div>
    </div>
  );
}

function ArchitectureWorkshopSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  const profile = getArchitectureProfile(workshop.architectureProfileId);
  const promoteCurrentState = () => {
    const summary = [
      workshop.currentState.architecture && `Architecture: ${workshop.currentState.architecture}`,
      workshop.currentState.technologyStack && `Technology stack: ${workshop.currentState.technologyStack}`,
      workshop.currentState.constraints && `Constraints: ${workshop.currentState.constraints}`,
    ].filter(Boolean).join("\n");
    if (!summary) return;
    update({ currentState: { ...workshop.currentState, architecture: summary } });
  };
  return <div id="architecture" className="scroll-mt-24 space-y-4"><ClientArchitectureProfile profileId={workshop.architectureProfileId} referenceArchitectureId={workshop.referenceArchitectureId} clientName={workshop.clientName} siteName={workshop.siteName} sector={workshop.sector} region={workshop.region} country={workshop.country} onProfileIdChange={(architectureProfileId) => update({ architectureProfileId })} /><Card><CardHeader><CardTitle>Architecture discovery prompts</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border bg-muted/25 p-3"><p className="text-xs font-semibold">Capture concisely</p><ul className="mt-2 space-y-1 text-[0.72rem] leading-5 text-muted-foreground"><li>• Current systems and technology stack</li><li>• Data flows and integrations</li><li>• Legacy and planned systems</li><li>• Architecture constraints and pain points</li><li>• Target-state themes and follow-up questions</li></ul></div><div className="rounded-lg border bg-muted/25 p-3"><p className="text-xs font-semibold">Profile status</p><p className="mt-2 text-[0.72rem] leading-5 text-muted-foreground">{profile ? `${profile.elements.length} architecture elements and ${profile.connections.length} connections are reusable across engagements for this client/site.` : "No reusable profile is linked yet. Create or select one above."}</p><Button size="sm" variant="outline" className="mt-3" onClick={promoteCurrentState}>Promote current-state notes</Button></div></CardContent></Card></div>;
}

function SetupSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  return <Card><CardHeader><CardTitle>Setup</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><div><label className="field-label">Client name</label><Input value={workshop.clientName} onChange={(event) => update({ clientName: event.target.value })} /></div><div><label className="field-label">Site name</label><Input value={workshop.siteName} onChange={(event) => update({ siteName: event.target.value })} /></div><div><label className="field-label">Sector</label><Select value={workshop.sector} onChange={(event) => { const sector = event.target.value as Sector; update({ sector, sectorFocus: "" }); }}>{sectors.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div><div><label className="field-label">Sector Focus / Sub-segment <span className="font-normal text-muted-foreground">(optional)</span></label><Select value={workshop.sectorFocus ?? ""} onChange={(event) => update({ sectorFocus: normalizeSectorFocus(workshop.sector, event.target.value) })}><option value="">No specific sector focus</option>{getSectorFocusOptions(workshop.sector).map((item) => <option key={item} value={item}>{item}</option>)}</Select></div><div><label className="field-label">Region</label><Select value={workshop.region} onChange={(event) => update({ region: event.target.value })}>{regions.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div><div><label className="field-label">Country</label><Input value={workshop.country} onChange={(event) => update({ country: event.target.value })} /></div><div><label className="field-label">Workshop date</label><Input type="date" value={workshop.workshopDate} onChange={(event) => update({ workshopDate: event.target.value })} /></div><div><label className="field-label">Facilitator</label><Input value={workshop.facilitatorName} onChange={(event) => update({ facilitatorName: event.target.value })} /></div><div><label className="field-label">Status</label><Select value={workshop.status} onChange={(event) => update({ status: event.target.value as EngagementStatus })}>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div><div className="sm:col-span-2"><label className="field-label">Workshop purpose</label><Textarea value={workshop.purpose} onChange={(event) => update({ purpose: event.target.value })} /></div></CardContent></Card>;
}

function AgendaSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  return <Card><CardHeader><div className="flex items-center justify-between"><CardTitle>Topic-based agenda</CardTitle><Button size="sm" variant="outline" onClick={() => update({ agenda: [...workshop.agenda, { id: uid("topic"), title: "New topic", notes: "" }] })}><Plus className="mr-1 h-3.5 w-3.5" />Topic</Button></div></CardHeader><CardContent className="space-y-3">{workshop.agenda.map((topic, index) => <div key={topic.id} className="rounded-lg border bg-muted/20 p-3"><div className="flex gap-2"><span className="mt-2 text-xs font-semibold text-muted-foreground">{index + 1}</span><Input value={topic.title} onChange={(event) => update({ agenda: workshop.agenda.map((item) => item.id === topic.id ? { ...item, title: event.target.value } : item) })} /><Button size="icon" variant="ghost" onClick={() => update({ agenda: workshop.agenda.filter((item) => item.id !== topic.id) })}><Trash2 className="h-4 w-4" /></Button></div><Textarea value={topic.notes} onChange={(event) => update({ agenda: workshop.agenda.map((item) => item.id === topic.id ? { ...item, notes: event.target.value } : item) })} className="mt-2 min-h-[86px]" placeholder="Compact notes for this topic…" /></div>)}</CardContent></Card>;
}

function BrainstormSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  const [text, setText] = React.useState(""); const [tag, setTag] = React.useState<BrainstormNote["tag"]>("Idea"); const [topicId, setTopicId] = React.useState("");
  const add = () => { if (!text.trim()) return; update({ brainstorming: [...workshop.brainstorming, { id: uid("brainstorm"), text: text.trim(), tag, topicId: topicId || undefined }] }); setText(""); };
  return <Card><CardHeader><CardTitle>Brainstorming notes</CardTitle></CardHeader><CardContent><div className="grid gap-2 rounded-lg border bg-muted/20 p-3 sm:grid-cols-[140px_1fr_180px_auto]"><Select value={tag} onChange={(event) => setTag(event.target.value as BrainstormNote["tag"])}>{["Idea", "Pain point", "Risk", "Question", "Opportunity"].map((item) => <option key={item}>{item}</option>)}</Select><Input value={text} onChange={(event) => setText(event.target.value)} placeholder="Capture a short note…" /><Select value={topicId} onChange={(event) => setTopicId(event.target.value)}><option value="">No topic link</option>{workshop.agenda.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</Select><Button onClick={add}><Plus className="h-4 w-4" /></Button></div><div className="mt-3 grid gap-2 sm:grid-cols-2">{workshop.brainstorming.map((note) => <div key={note.id} className="rounded-lg border bg-card p-3"><div className="flex items-start justify-between gap-2"><Badge variant={note.tag === "Risk" ? "danger" : note.tag === "Pain point" ? "warning" : "secondary"}>{note.tag}</Badge><Button size="icon" variant="ghost" onClick={() => update({ brainstorming: workshop.brainstorming.filter((item) => item.id !== note.id) })}><Trash2 className="h-3.5 w-3.5" /></Button></div><Textarea value={note.text} onChange={(event) => update({ brainstorming: workshop.brainstorming.map((item) => item.id === note.id ? { ...item, text: event.target.value } : item) })} className="mt-2 min-h-[74px] border-0 bg-transparent p-0 shadow-none focus-visible:ring-0" /></div>)}</div></CardContent></Card>;
}

function PrioritiesSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  return <Card><CardHeader><div className="flex items-center justify-between"><CardTitle>Customer priorities</CardTitle><Button size="sm" variant="outline" onClick={() => update({ priorities: [...workshop.priorities, { id: uid("priority"), title: "New priority", description: "", importance: "Medium" }] })}><Plus className="mr-1 h-3.5 w-3.5" />Priority</Button></div></CardHeader><CardContent className="space-y-3">{workshop.priorities.map((priority) => <div key={priority.id} className="rounded-lg border bg-muted/20 p-3"><div className="grid gap-2 sm:grid-cols-[1fr_140px_auto]"><Input value={priority.title} onChange={(event) => update({ priorities: workshop.priorities.map((item) => item.id === priority.id ? { ...item, title: event.target.value } : item) })} /><Select value={priority.importance} onChange={(event) => update({ priorities: workshop.priorities.map((item) => item.id === priority.id ? { ...item, importance: event.target.value as Priority } : item) })}>{priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select><Button size="icon" variant="ghost" onClick={() => update({ priorities: workshop.priorities.filter((item) => item.id !== priority.id) })}><Trash2 className="h-4 w-4" /></Button></div><Textarea value={priority.description} onChange={(event) => update({ priorities: workshop.priorities.map((item) => item.id === priority.id ? { ...item, description: event.target.value } : item) })} className="mt-2 min-h-[72px]" /></div>)}</CardContent></Card>;
}

function CurrentStateSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  return <Card><CardHeader><CardTitle>Current state notes</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">{(Object.keys(currentStateLabels) as (keyof DiscoveryWorkshopRecord["currentState"])[]).map((key) => <div key={key}><label className="field-label">{currentStateLabels[key]}</label><Textarea value={workshop.currentState[key]} onChange={(event) => update({ currentState: { ...workshop.currentState, [key]: event.target.value } })} className="min-h-[105px]" /></div>)}</CardContent></Card>;
}

function ImprovementSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  const patch = (id: string, values: Partial<ImprovementArea>) => update({ improvementAreas: workshop.improvementAreas.map((item) => item.id === id ? { ...item, ...values } : item) });
  const architectureElements = getArchitectureProfile(workshop.architectureProfileId)?.elements ?? [];
  return <Card><CardHeader><div className="flex items-center justify-between"><CardTitle>Gap / improvement areas</CardTitle><Button size="sm" variant="outline" onClick={() => update({ improvementAreas: [...workshop.improvementAreas, { id: uid("improvement"), title: "New improvement area", description: "", businessImpact: "", urgency: "Medium", evidence: "", owner: "", notes: "" }] })}><Plus className="mr-1 h-3.5 w-3.5" />Area</Button></div></CardHeader><CardContent className="space-y-3">{workshop.improvementAreas.map((area) => <div key={area.id} className="rounded-lg border bg-muted/20 p-3"><div className="grid gap-2 sm:grid-cols-[1fr_140px_auto]"><Input value={area.title} onChange={(event) => patch(area.id, { title: event.target.value })} /><Select value={area.urgency} onChange={(event) => patch(area.id, { urgency: event.target.value as Priority })}>{priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select><Button size="icon" variant="ghost" onClick={() => update({ improvementAreas: workshop.improvementAreas.filter((item) => item.id !== area.id) })}><Trash2 className="h-4 w-4" /></Button></div><div className="mt-2 grid gap-2 sm:grid-cols-2"><Textarea value={area.description} onChange={(event) => patch(area.id, { description: event.target.value })} placeholder="Description" /><Textarea value={area.businessImpact} onChange={(event) => patch(area.id, { businessImpact: event.target.value })} placeholder="Business impact" /><Textarea value={area.evidence} onChange={(event) => patch(area.id, { evidence: event.target.value })} placeholder="Evidence or observation" /><div className="space-y-2"><Input value={area.owner} onChange={(event) => patch(area.id, { owner: event.target.value })} placeholder="Owner / stakeholder" /><Textarea value={area.notes} onChange={(event) => patch(area.id, { notes: event.target.value })} placeholder="Notes" className="min-h-[58px]" /></div></div>{architectureElements.length ? <div className="mt-2"><label className="field-label">Linked architecture element</label><Select value={area.architectureElementId ?? ""} onChange={(event) => patch(area.id, { architectureElementId: event.target.value || undefined })}><option value="">No linked architecture element</option>{architectureElements.map((element) => <option key={element.id} value={element.id}>{element.layer} · {element.name}</option>)}</Select></div> : null}</div>)}</CardContent></Card>;
}

function NextStepsSection({ workshop, update }: { workshop: DiscoveryWorkshopRecord; update: (patch: Partial<DiscoveryWorkshopRecord>) => void }) {
  const [step, setStep] = React.useState(""); const [question, setQuestion] = React.useState("");
  return <div className="grid gap-4 lg:grid-cols-2"><Card><CardHeader><CardTitle>Potential next steps</CardTitle></CardHeader><CardContent><div className="flex gap-2"><Input value={step} onChange={(event) => setStep(event.target.value)} placeholder="Exploratory next step…" /><Button onClick={() => { if (step.trim()) update({ potentialNextSteps: [...workshop.potentialNextSteps, step.trim()] }); setStep(""); }}><Plus className="h-4 w-4" /></Button></div><div className="mt-3 space-y-2">{workshop.potentialNextSteps.map((item, index) => <div key={`${index}-${item}`} className="flex items-center gap-2 rounded-lg border p-3 text-xs"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /><span className="flex-1">{item}</span><Button size="icon" variant="ghost" onClick={() => update({ potentialNextSteps: workshop.potentialNextSteps.filter((_, row) => row !== index) })}><Trash2 className="h-3.5 w-3.5" /></Button></div>)}</div><p className="mt-3 text-[0.72rem] leading-5 text-muted-foreground">Next steps remain exploratory. A scored assessment, forced recommendation, roadmap, or Gantt is not required.</p></CardContent></Card><Card><CardHeader><CardTitle>Follow-up questions</CardTitle></CardHeader><CardContent><div className="flex gap-2"><Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Question for the next conversation…" /><Button onClick={() => { if (question.trim()) update({ followUpQuestions: [...workshop.followUpQuestions, question.trim()] }); setQuestion(""); }}><Plus className="h-4 w-4" /></Button></div><div className="mt-3 space-y-2">{workshop.followUpQuestions.map((item, index) => <div key={`${index}-${item}`} className="flex items-start gap-2 rounded-lg border p-3 text-xs"><span className="font-semibold text-primary">Q</span><span className="flex-1 leading-5">{item}</span><Button size="icon" variant="ghost" onClick={() => update({ followUpQuestions: workshop.followUpQuestions.filter((_, row) => row !== index) })}><Trash2 className="h-3.5 w-3.5" /></Button></div>)}</div></CardContent></Card></div>;
}
