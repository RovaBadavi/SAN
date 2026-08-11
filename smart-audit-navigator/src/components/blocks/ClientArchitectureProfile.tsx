import * as React from "react";
import { Boxes, GitBranch, Layers3, Link2, Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { uid } from "@/lib/utils";
import type {
  ArchitectureCriticality,
  ArchitectureElement,
  ArchitectureLayer,
  ArchitectureLifecycle,
  ArchitectureViewMode,
  ClientArchitectureProfile,
  ReferenceArchitecture,
  Sector,
} from "@/types";
import { architectureLayers } from "@/types";
import {
  addArchitectureConnection,
  addArchitectureElement,
  createArchitectureProfile,
  deleteArchitectureConnection,
  deleteArchitectureElement,
  getArchitectureProfile,
  getArchitectureProfiles,
  getReferenceArchitecture,
  updateArchitectureElement,
} from "@/services/architectureService";

const criticalities: ArchitectureCriticality[] = ["Low", "Medium", "High", "Mission Critical"];
const lifecycleStates: ArchitectureLifecycle[] = ["Strategic", "Current", "Legacy", "Planned", "Retiring"];
const viewModes: ArchitectureViewMode[] = ["Current state", "Target state"];

const blankElement = (siteName: string): ArchitectureElement => ({
  id: uid("architecture-element"),
  name: "",
  layer: "Applications and Systems",
  description: "",
  owner: "",
  businessFunction: "",
  criticality: "Medium",
  lifecycleState: "Current",
  hostingModel: "",
  regionSite: siteName,
  dataHandled: "",
  interfacesDependencies: [],
  constraints: "",
  knownRisks: "",
  notes: "",
  viewMode: "Current state",
});

function ArchitectureCanvas({
  profile,
  elements,
  reference,
  showReferenceOverlay,
}: {
  profile: ClientArchitectureProfile;
  elements: ArchitectureElement[];
  reference?: ReferenceArchitecture;
  showReferenceOverlay: boolean;
}) {
  const layerHeight = 88;
  const width = 960;
  const height = architectureLayers.length * layerHeight + 16;
  const positions = new Map<string, { x: number; y: number }>();
  architectureLayers.forEach((layer, layerIndex) => {
    const layerItems = elements.filter((element) => element.layer === layer).slice(0, 4);
    layerItems.forEach((element, itemIndex) => {
      positions.set(element.id, { x: 205 + itemIndex * 180, y: 13 + layerIndex * layerHeight });
    });
  });

  return (
    <div className="overflow-x-auto rounded-xl border bg-slate-50/80 dark:bg-slate-950/30" aria-label="Layered client architecture visualization">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[820px]" role="img" aria-label={`${profile.name} architecture layers and relationships`}>
        <defs>
          <marker id={`arrow-${profile.id}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 z" className="fill-slate-400 dark:fill-slate-600" />
          </marker>
        </defs>
        {architectureLayers.map((layer, layerIndex) => {
          const y = 8 + layerIndex * layerHeight;
          const capabilities = reference?.layers.find((item) => item.name === layer)?.capabilities ?? [];
          const capabilityLabel = capabilities.length
            ? `${capabilities[0].name}${capabilities.length > 1 ? ` · +${capabilities.length - 1}` : ""}`
            : "No configured reference capability";
          return (
            <g key={layer}>
              <rect x="8" y={y} width="944" height="76" rx="10" className="fill-white/80 stroke-slate-200 dark:fill-slate-900/70 dark:stroke-slate-800" />
              <text x="22" y={y + 28} className="fill-slate-800 text-[12px] font-semibold dark:fill-slate-200">{layer}</text>
              <text x="22" y={y + 45} className="fill-slate-500 text-[9px] dark:fill-slate-400">{elements.filter((element) => element.layer === layer).length} element(s)</text>
              {showReferenceOverlay && reference ? (
                <g>
                  <rect x="205" y={y + 57} width="700" height="14" rx="5" className="fill-blue-50/90 stroke-blue-300 stroke-dasharray-[4_3] dark:fill-blue-950/40 dark:stroke-blue-700" />
                  <text x="214" y={y + 67} className="fill-blue-700 text-[7.5px] font-medium dark:fill-blue-300">Reference · {capabilityLabel}</text>
                </g>
              ) : null}
            </g>
          );
        })}
        {profile.connections.map((connection) => {
          const source = positions.get(connection.sourceElementId);
          const target = positions.get(connection.targetElementId);
          if (!source || !target) return null;
          return (
            <g key={connection.id}>
              <line
                x1={source.x + 150}
                y1={source.y + 23}
                x2={target.x}
                y2={target.y + 23}
                className="stroke-slate-400 dark:stroke-slate-600"
                strokeWidth="1.5"
                markerEnd={`url(#arrow-${profile.id})`}
              />
              <title>{connection.label || connection.dataFlow || "Architecture relationship"}</title>
            </g>
          );
        })}
        {elements.map((element) => {
          const position = positions.get(element.id);
          if (!position) return null;
          const tone = element.lifecycleState === "Legacy" || element.criticality === "Mission Critical"
            ? "fill-rose-50 stroke-rose-300 dark:fill-rose-950/50 dark:stroke-rose-800"
            : element.viewMode === "Target state"
              ? "fill-blue-50 stroke-blue-300 dark:fill-blue-950/50 dark:stroke-blue-800"
              : "fill-emerald-50 stroke-emerald-300 dark:fill-emerald-950/45 dark:stroke-emerald-800";
          return (
            <g key={element.id}>
              <rect x={position.x} y={position.y} width="158" height="44" rx="9" className={tone} />
              <text x={position.x + 10} y={position.y + 19} className="fill-slate-900 text-[10px] font-semibold dark:fill-slate-100">
                {element.name.length > 22 ? `${element.name.slice(0, 21)}…` : element.name}
              </text>
              <text x={position.x + 10} y={position.y + 34} className="fill-slate-500 text-[8px] dark:fill-slate-400">{element.lifecycleState} · {element.criticality}</text>
              <title>{`${element.name} · ${element.description}`}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ClientArchitectureProfile({
  profileId,
  referenceArchitectureId,
  clientName,
  siteName,
  sector,
  region,
  country,
  onProfileIdChange,
  compact = false,
  readOnly = false,
}: {
  profileId?: string;
  referenceArchitectureId?: string;
  clientName: string;
  siteName: string;
  sector?: Sector;
  region?: string;
  country?: string;
  onProfileIdChange?: (id?: string) => void;
  compact?: boolean;
  readOnly?: boolean;
}) {
  const [revision, setRevision] = React.useState(0);
  const profiles = React.useMemo(() => getArchitectureProfiles(), [revision]);
  const profile = profileId ? getArchitectureProfile(profileId) : undefined;
  const reference = getReferenceArchitecture(referenceArchitectureId);
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ArchitectureElement>(() => blankElement(siteName));
  const [layerFilter, setLayerFilter] = React.useState<ArchitectureLayer | "">("");
  const [criticalityFilter, setCriticalityFilter] = React.useState<ArchitectureCriticality | "">("");
  const [lifecycleFilter, setLifecycleFilter] = React.useState<ArchitectureLifecycle | "">("");
  const [viewFilter, setViewFilter] = React.useState<ArchitectureViewMode | "">("");
  const [siteFilter, setSiteFilter] = React.useState("");
  const [showReferenceOverlay, setShowReferenceOverlay] = React.useState(Boolean(referenceArchitectureId));
  const [connectionDraft, setConnectionDraft] = React.useState({ sourceElementId: "", targetElementId: "", label: "", dataFlow: "" });

  React.useEffect(() => {
    if (referenceArchitectureId) setShowReferenceOverlay(true);
  }, [referenceArchitectureId]);

  const createProfile = () => {
    if (!clientName.trim() || !siteName.trim()) return;
    const created = createArchitectureProfile({ clientName, siteName, sector, region, country });
    onProfileIdChange?.(created.id);
    setRevision((value) => value + 1);
  };

  const saveElement = () => {
    if (!profile || !editing.name.trim()) return;
    const existing = profile.elements.some((element) => element.id === editing.id);
    if (existing) updateArchitectureElement(profile.id, editing.id, editing);
    else addArchitectureElement(profile.id, editing);
    setEditorOpen(false);
    setEditing(blankElement(profile.siteName));
    setRevision((value) => value + 1);
  };

  const saveConnection = () => {
    if (!profile || !connectionDraft.sourceElementId || !connectionDraft.targetElementId || connectionDraft.sourceElementId === connectionDraft.targetElementId) return;
    addArchitectureConnection(profile.id, {
      sourceElementId: connectionDraft.sourceElementId,
      targetElementId: connectionDraft.targetElementId,
      label: connectionDraft.label.trim() || undefined,
      dataFlow: connectionDraft.dataFlow.trim() || undefined,
    });
    setConnectionDraft({ sourceElementId: "", targetElementId: "", label: "", dataFlow: "" });
    setRevision((value) => value + 1);
  };

  const siteOptions = [...new Set((profile?.elements ?? []).map((element) => element.regionSite).filter(Boolean))].sort();
  const filteredElements = (profile?.elements ?? []).filter((element) =>
    (!layerFilter || element.layer === layerFilter)
    && (!criticalityFilter || element.criticality === criticalityFilter)
    && (!lifecycleFilter || element.lifecycleState === lifecycleFilter)
    && (!viewFilter || element.viewMode === viewFilter)
    && (!siteFilter || element.regionSite === siteFilter),
  );

  return (
    <Card className="overflow-hidden border-t-2 border-t-cyan-500">
      <CardHeader className="bg-cyan-50/65 pb-3 dark:bg-cyan-950/20">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Boxes className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
              Client Architecture Profile
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Reusable client/site architecture context. Profiles can differ by company, site, operating model, systems, and technology landscape.
            </p>
          </div>
          {profile ? <Badge variant="info">{profile.elements.length} elements</Badge> : <Badge variant="outline">No profile selected</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Select value={profileId ?? ""} onChange={(event) => onProfileIdChange?.(event.target.value || undefined)} disabled={readOnly} aria-label="Client architecture profile">
            <option value="">Continue without architecture profile</option>
            {profiles.map((item) => <option key={item.id} value={item.id}>{item.clientName} · {item.siteName} · {item.name}</option>)}
          </Select>
          {!readOnly ? (
            <Button variant="outline" onClick={createProfile} disabled={!clientName.trim() || !siteName.trim()}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Create profile
            </Button>
          ) : null}
        </div>

        {profile ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{profile.clientName}</Badge>
              <Badge variant="outline">{profile.siteName}</Badge>
              {profile.sector ? <Badge variant="outline">{profile.sector}</Badge> : null}
              <Badge variant="outline"><GitBranch className="mr-1 h-3 w-3" />{profile.connections.length} connections</Badge>
              {reference ? (
                <Button size="sm" variant={showReferenceOverlay ? "soft" : "outline"} onClick={() => setShowReferenceOverlay((value) => !value)}>
                  <Layers3 className="mr-1 h-3.5 w-3.5" />
                  {showReferenceOverlay ? "Hide" : "Show"} reference overlay
                </Button>
              ) : null}
            </div>

            {!compact ? (
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                <Select value={layerFilter} onChange={(event) => setLayerFilter(event.target.value as ArchitectureLayer | "")}>
                  <option value="">All layers</option>
                  {architectureLayers.map((layer) => <option key={layer}>{layer}</option>)}
                </Select>
                <Select value={criticalityFilter} onChange={(event) => setCriticalityFilter(event.target.value as ArchitectureCriticality | "")}>
                  <option value="">All criticality</option>
                  {criticalities.map((item) => <option key={item}>{item}</option>)}
                </Select>
                <Select value={lifecycleFilter} onChange={(event) => setLifecycleFilter(event.target.value as ArchitectureLifecycle | "")}>
                  <option value="">All lifecycle states</option>
                  {lifecycleStates.map((item) => <option key={item}>{item}</option>)}
                </Select>
                <Select value={viewFilter} onChange={(event) => setViewFilter(event.target.value as ArchitectureViewMode | "")}>
                  <option value="">Current and target state</option>
                  {viewModes.map((item) => <option key={item}>{item}</option>)}
                </Select>
                <Select value={siteFilter} onChange={(event) => setSiteFilter(event.target.value)}>
                  <option value="">All sites / regions</option>
                  {siteOptions.map((item) => <option key={item}>{item}</option>)}
                </Select>
              </div>
            ) : null}

            <ArchitectureCanvas profile={profile} elements={filteredElements} reference={reference} showReferenceOverlay={showReferenceOverlay} />

            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {filteredElements.map((element) => (
                <div key={element.id} className="rounded-xl border bg-card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{element.name}</p>
                      <p className="mt-1 text-[0.68rem] text-muted-foreground">{element.layer}</p>
                    </div>
                    <Badge variant={element.lifecycleState === "Legacy" ? "danger" : element.viewMode === "Target state" ? "info" : "secondary"}>{element.lifecycleState}</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge variant="outline">{element.criticality}</Badge>
                    <Badge variant="outline">{element.viewMode}</Badge>
                    {element.regionSite ? <Badge variant="outline">{element.regionSite}</Badge> : null}
                  </div>
                  {element.knownRisks ? <p className="mt-2 line-clamp-2 text-[0.7rem] leading-4 text-muted-foreground">{element.knownRisks}</p> : null}
                  {element.interfacesDependencies.length ? <p className="mt-2 text-[0.68rem] text-muted-foreground">Dependencies: {element.interfacesDependencies.slice(0, 3).join(", ")}</p> : null}
                  {!readOnly ? (
                    <div className="mt-2 flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setEditing({ ...element }); setEditorOpen(true); }}>Edit</Button>
                      <Button size="icon" variant="ghost" onClick={() => { deleteArchitectureElement(profile.id, element.id); setRevision((value) => value + 1); }} aria-label={`Delete ${element.name}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            {!readOnly ? (
              <Button size="sm" variant="outline" onClick={() => { setEditing(blankElement(profile.siteName)); setEditorOpen(true); }}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add architecture element
              </Button>
            ) : null}

            {!compact ? (
              <div className="rounded-xl border bg-muted/15 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-2 text-xs font-semibold"><Link2 className="h-3.5 w-3.5 text-cyan-700" />Connections and data flows</p>
                    <p className="mt-1 text-[0.7rem] text-muted-foreground">Document interfaces, dependencies, and data movement between architecture elements.</p>
                  </div>
                  <Badge variant="outline">{profile.connections.length}</Badge>
                </div>
                {!readOnly ? (
                  <div className="mt-3 grid gap-2 lg:grid-cols-[1fr_1fr_0.8fr_1.2fr_auto]">
                    <Select value={connectionDraft.sourceElementId} onChange={(event) => setConnectionDraft({ ...connectionDraft, sourceElementId: event.target.value })} aria-label="Connection source element">
                      <option value="">Source element</option>
                      {profile.elements.map((element) => <option key={element.id} value={element.id}>{element.name}</option>)}
                    </Select>
                    <Select value={connectionDraft.targetElementId} onChange={(event) => setConnectionDraft({ ...connectionDraft, targetElementId: event.target.value })} aria-label="Connection target element">
                      <option value="">Target element</option>
                      {profile.elements.map((element) => <option key={element.id} value={element.id}>{element.name}</option>)}
                    </Select>
                    <Input value={connectionDraft.label} onChange={(event) => setConnectionDraft({ ...connectionDraft, label: event.target.value })} placeholder="Relationship" />
                    <Input value={connectionDraft.dataFlow} onChange={(event) => setConnectionDraft({ ...connectionDraft, dataFlow: event.target.value })} placeholder="Data flow / dependency" />
                    <Button size="sm" variant="outline" onClick={saveConnection} disabled={!connectionDraft.sourceElementId || !connectionDraft.targetElementId || connectionDraft.sourceElementId === connectionDraft.targetElementId}>
                      <Plus className="mr-1 h-3.5 w-3.5" />Add
                    </Button>
                  </div>
                ) : null}
                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  {profile.connections.map((connection) => {
                    const source = profile.elements.find((element) => element.id === connection.sourceElementId);
                    const target = profile.elements.find((element) => element.id === connection.targetElementId);
                    return (
                      <div key={connection.id} className="flex items-start justify-between gap-3 rounded-lg border bg-card p-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{source?.name ?? "Unknown source"} → {target?.name ?? "Unknown target"}</p>
                          <p className="mt-1 text-[0.68rem] text-muted-foreground">{connection.label || "Architecture dependency"}{connection.dataFlow ? ` · ${connection.dataFlow}` : ""}</p>
                        </div>
                        {!readOnly ? (
                          <Button size="icon" variant="ghost" onClick={() => { deleteArchitectureConnection(profile.id, connection.id); setRevision((value) => value + 1); }} aria-label="Delete architecture connection">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    );
                  })}
                  {!profile.connections.length ? <p className="text-xs text-muted-foreground">No architecture connections have been recorded yet.</p> : null}
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
            Select an existing architecture profile, create one for this client/site, or continue without architecture context.
          </div>
        )}
      </CardContent>

      <Modal open={editorOpen} onClose={() => setEditorOpen(false)} title={editing.name ? `Architecture element · ${editing.name}` : "Add architecture element"} className="max-w-4xl">
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="field-label">Element name</label><Input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} /></div>
          <div><label className="field-label">Architecture layer</label><Select value={editing.layer} onChange={(event) => setEditing({ ...editing, layer: event.target.value as ArchitectureLayer })}>{architectureLayers.map((layer) => <option key={layer}>{layer}</option>)}</Select></div>
          <div className="sm:col-span-2"><label className="field-label">Description</label><Textarea value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} /></div>
          <div><label className="field-label">Owner</label><Input value={editing.owner} onChange={(event) => setEditing({ ...editing, owner: event.target.value })} /></div>
          <div><label className="field-label">Business function</label><Input value={editing.businessFunction} onChange={(event) => setEditing({ ...editing, businessFunction: event.target.value })} /></div>
          <div><label className="field-label">Criticality</label><Select value={editing.criticality} onChange={(event) => setEditing({ ...editing, criticality: event.target.value as ArchitectureCriticality })}>{criticalities.map((item) => <option key={item}>{item}</option>)}</Select></div>
          <div><label className="field-label">Lifecycle state</label><Select value={editing.lifecycleState} onChange={(event) => setEditing({ ...editing, lifecycleState: event.target.value as ArchitectureLifecycle })}>{lifecycleStates.map((item) => <option key={item}>{item}</option>)}</Select></div>
          <div><label className="field-label">Architecture view</label><Select value={editing.viewMode} onChange={(event) => setEditing({ ...editing, viewMode: event.target.value as ArchitectureViewMode })}>{viewModes.map((item) => <option key={item}>{item}</option>)}</Select></div>
          <div><label className="field-label">Hosting model</label><Input value={editing.hostingModel} onChange={(event) => setEditing({ ...editing, hostingModel: event.target.value })} /></div>
          <div><label className="field-label">Vendor</label><Input value={editing.vendor ?? ""} onChange={(event) => setEditing({ ...editing, vendor: event.target.value })} /></div>
          <div><label className="field-label">Version</label><Input value={editing.version ?? ""} onChange={(event) => setEditing({ ...editing, version: event.target.value })} /></div>
          <div><label className="field-label">Region / site</label><Input value={editing.regionSite} onChange={(event) => setEditing({ ...editing, regionSite: event.target.value })} /></div>
          <div className="sm:col-span-2"><label className="field-label">Data handled</label><Textarea value={editing.dataHandled} onChange={(event) => setEditing({ ...editing, dataHandled: event.target.value })} /></div>
          <div className="sm:col-span-2"><label className="field-label">Interfaces / dependencies <span className="font-normal text-muted-foreground">(one per line or comma-separated)</span></label><Textarea value={editing.interfacesDependencies.join("\n")} onChange={(event) => setEditing({ ...editing, interfacesDependencies: event.target.value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean) })} /></div>
          <div><label className="field-label">Constraints</label><Textarea value={editing.constraints} onChange={(event) => setEditing({ ...editing, constraints: event.target.value })} /></div>
          <div><label className="field-label">Known risks</label><Textarea value={editing.knownRisks} onChange={(event) => setEditing({ ...editing, knownRisks: event.target.value })} /></div>
          <div className="sm:col-span-2"><label className="field-label">Notes</label><Textarea value={editing.notes} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
          <Button onClick={saveElement}><Save className="mr-1.5 h-3.5 w-3.5" />Save element</Button>
        </div>
      </Modal>
    </Card>
  );
}
