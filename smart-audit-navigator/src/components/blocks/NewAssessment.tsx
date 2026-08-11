import * as React from "react";
import { Check, CircleDollarSign, ClipboardList, Layers3, Plus, RotateCcw, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { navigate } from "@/lib/navigation";
import { uid } from "@/lib/utils";
import type { AssessmentMode, AssessmentQuestion, CategoryName, CommercialStage, Sector } from "@/types";
import { categories, categoryNumbers, sectors } from "@/types";
import { createAssessment } from "@/services/assessmentService";
import { getQuestions, normalizeQuestionDefinition } from "@/services/questionBankService";
import { getCpgFrameworkConfig } from "@/services/storageService";
import { getReferenceArchitectures } from "@/services/architectureService";
import { validateCommercialRecord } from "@/services/commercialService";
import { priorityMatrix } from "@/data/priorityMatrix";
import { getSectorFocusOptions, normalizeSectorFocus } from "@/data/sectorSubSegments";
import ClientArchitectureProfile from "./ClientArchitectureProfile";
import { PageHeader, PriorityBadge } from "./shared";

const regions = ["Middle East & Africa", "Europe", "North America", "Asia Pacific"];

type NewAssessmentForm = {
  sector: Sector;
  sectorFocus: string;
  region: string;
  country: string;
  clientName: string;
  siteName: string;
  workshopDate: string;
  consultantName: string;
  notes: string;
  mode: AssessmentMode;
};

type ArchitectureChoice = "existing" | "create" | "none";

function resolveFrameworkName(selected: string, names: string[]) {
  const aliases: Record<string, string[]> = {
    "Food & Beverage": ["Food & Beverage", "F&B"],
    "Personal Care": ["Personal Care", "Personal care"],
    "Household Products": ["Household Products", "Household products"],
    "Consumer Supply Chain": ["Consumer Supply Chain", "CPG", "Other"],
  };
  const candidates = aliases[selected] ?? [selected];
  return names.find((name) => candidates.some((candidate) => candidate.toLowerCase() === name.toLowerCase()));
}

export default function NewAssessment() {
  const framework = getCpgFrameworkConfig();
  const referenceArchitectures = getReferenceArchitectures();
  const [form, setForm] = React.useState<NewAssessmentForm>({ sector: "MMM", sectorFocus: "", region: "Middle East & Africa", country: "", clientName: "", siteName: "", workshopDate: new Date().toISOString().slice(0, 10), consultantName: "", notes: "", mode: "Focused Assessment" });
  const [selected, setSelected] = React.useState<CategoryName[]>(["Operational Excellence", "Asset Management", "Data Management"]);
  const [customQuestions, setCustomQuestions] = React.useState<Partial<Record<CategoryName, AssessmentQuestion[]>>>({});
  const [customCategory, setCustomCategory] = React.useState<CategoryName>("Operational Excellence");
  const [customText, setCustomText] = React.useState("");
  const [architectureChoice, setArchitectureChoice] = React.useState<ArchitectureChoice>("none");
  const [architectureProfileId, setArchitectureProfileId] = React.useState<string>();
  const [referenceArchitectureId, setReferenceArchitectureId] = React.useState<string>("");
  const [commercialEnabled, setCommercialEnabled] = React.useState(false);
  const [commercial, setCommercial] = React.useState({ offerTitle: "", offerValueAED: 0, currentStage: "Submitted" as CommercialStage, submittedAt: new Date().toISOString().slice(0, 10), transferredAt: "", translatedAt: "", notes: "" });
  const [message, setMessage] = React.useState("");

  const focusOptions = getSectorFocusOptions(form.sector);

  const setSector = (sector: Sector) => {
    const suggested = categories.filter((category) => priorityMatrix[sector][category] === "High");
    setForm((current) => ({ ...current, sector, sectorFocus: "", mode: sector === "CPG" ? "CPG Framework Assessment" : "Focused Assessment" }));
    setSelected(suggested.length ? suggested : ["Operational Excellence"]);
    setCustomQuestions({});
    setMessage("");
  };

  const toggle = (category: CategoryName) => setSelected((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);

  const addCustom = () => {
    if (!customText.trim()) return;
    const index = (customQuestions[customCategory]?.length ?? 0) + getQuestions(form.sector, customCategory, form.sectorFocus).length;
    const question = normalizeQuestionDefinition({ id: uid("custom-question"), title: customText.trim(), text: customText.trim(), source: "custom", kind: "optional" }, customCategory, index, { sector: form.sector, subSegment: form.sectorFocus || undefined, source: "custom" });
    setCustomQuestions((current) => ({ ...current, [customCategory]: [...(current[customCategory] ?? []), question] }));
    if (!selected.includes(customCategory)) setSelected((current) => [...current, customCategory]);
    setCustomText("");
  };

  const buildCategoryQuestions = () => {
    const result: Partial<Record<CategoryName, AssessmentQuestion[]>> = {};
    const focus = normalizeSectorFocus(form.sector, form.sectorFocus);
    if (form.sector === "CPG" && form.mode === "CPG Framework Assessment") {
      const frameworkName = focus ? resolveFrameworkName(focus, framework.subSegments.map((item) => item.name)) : undefined;
      const subSegment = framework.subSegments.find((item) => item.name === frameworkName);
      selected.forEach((category) => {
        const section = subSegment?.sections.find((item) => item.name === category);
        const configured = section?.questions?.length ? section.questions : getQuestions(form.sector, category, focus);
        result[category] = [...configured, ...(customQuestions[category] ?? [])].map((question) => ({ ...question }));
      });
      return result;
    }
    selected.forEach((category) => { result[category] = [...getQuestions(form.sector, category, focus), ...(customQuestions[category] ?? [])]; });
    return result;
  };

  const validateCommercial = () => {
    if (!commercialEnabled) return true;
    if (!commercial.offerTitle.trim()) { setMessage("Add an offer title or disable Commercial Details."); return false; }
    const errors = validateCommercialRecord({
      offerValueAED: commercial.offerValueAED,
      currentStage: commercial.currentStage,
      submittedAt: commercial.submittedAt,
      transferredAt: commercial.transferredAt || undefined,
      translatedAt: commercial.translatedAt || undefined,
    });
    if (errors.length) { setMessage(errors.join(" ")); return false; }
    return true;
  };

  const start = () => {
    if (!selected.length) { setMessage("Select at least one category or framework section before starting."); return; }
    if (!form.clientName.trim() || !form.siteName.trim() || !form.country.trim() || !form.consultantName.trim()) { setMessage("Complete client, site, country, and consultant details before starting."); return; }
    if (architectureChoice !== "none" && !architectureProfileId) { setMessage("Select or create a client architecture profile, or continue without one."); return; }
    if (!validateCommercial()) return;
    try {
      const assessment = createAssessment({
        ...form,
        sectorFocus: normalizeSectorFocus(form.sector, form.sectorFocus),
        selectedCategories: selected,
        categoryQuestions: buildCategoryQuestions(),
        architectureProfileId: architectureChoice === "none" ? undefined : architectureProfileId,
        referenceArchitectureId: referenceArchitectureId || undefined,
        commercial: commercialEnabled ? { ...commercial, transferredAt: commercial.transferredAt || undefined, translatedAt: commercial.translatedAt || undefined } : undefined,
      });
      navigate(`#/assessment/${assessment.id}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create the assessment.");
    }
  };

  return (
    <div className="page-shell">
      <PageHeader kicker="Maturity Assessment" title="Start a new assessment" description="Select scope, architecture context, commercial details, and the exact scorecard categories for this engagement." back={{ label: "Dashboard", route: "#/dashboard" }} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className="space-y-4">
          <Card className="border-emerald-200/70 dark:border-emerald-900/60"><CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/35 dark:to-teal-950/25"><CardTitle>Engagement setup</CardTitle></CardHeader><CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
            <div><label className="field-label">Engagement type</label><Input value="Maturity Assessment" disabled /></div><div><label className="field-label">Sector</label><Select value={form.sector} onChange={(event) => setSector(event.target.value as Sector)}>{sectors.map((item) => <option key={item}>{item}</option>)}</Select></div>
            <div className="sm:col-span-2"><label className="field-label">Sector Focus / Sub-segment <span className="font-normal text-muted-foreground">(optional, recommended)</span></label><Select value={form.sectorFocus} onChange={(event) => setForm({ ...form, sectorFocus: event.target.value })}><option value="">No specific sector focus</option>{focusOptions.map((item) => <option key={item}>{item}</option>)}</Select></div>
            <div><label className="field-label">Region</label><Select value={form.region} onChange={(event) => setForm({ ...form, region: event.target.value })}>{regions.map((item) => <option key={item}>{item}</option>)}</Select></div><div><label className="field-label">Country</label><Input value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} /></div>
            <div><label className="field-label">Client name</label><Input value={form.clientName} onChange={(event) => setForm({ ...form, clientName: event.target.value })} /></div><div><label className="field-label">Site name</label><Input value={form.siteName} onChange={(event) => setForm({ ...form, siteName: event.target.value })} /></div>
            <div><label className="field-label">Workshop date</label><Input type="date" value={form.workshopDate} onChange={(event) => setForm({ ...form, workshopDate: event.target.value })} /></div><div><label className="field-label">Consultant name</label><Input value={form.consultantName} onChange={(event) => setForm({ ...form, consultantName: event.target.value })} /></div>
            <div className="sm:col-span-2"><label className="field-label">Optional notes</label><Textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="min-h-[76px]" /></div>
          </CardContent></Card>

          <Card><CardHeader className="bg-gradient-to-r from-blue-50/80 to-cyan-50/70 dark:from-blue-950/30 dark:to-cyan-950/20"><CardTitle>Assessment mode and scope</CardTitle></CardHeader><CardContent className="space-y-4 pt-5">
            <div><label className="field-label">Assessment mode</label><div className="grid gap-2 sm:grid-cols-3">{(["Full Assessment", "Focused Assessment", ...(form.sector === "CPG" ? ["CPG Framework Assessment"] : [])] as AssessmentMode[]).map((mode) => <button type="button" key={mode} onClick={() => { setForm({ ...form, mode }); if (mode === "Full Assessment") setSelected([...categories]); }} className={`rounded-lg border p-3 text-left text-xs font-semibold transition ${form.mode === mode ? "border-primary bg-accent text-primary" : "bg-card hover:border-primary/30"}`}>{mode}</button>)}</div></div>
            {form.sector === "CPG" && form.mode === "CPG Framework Assessment" ? <div className="rounded-lg border border-violet-200 bg-violet-50/60 p-3 text-xs leading-5 text-violet-900 dark:border-violet-900/60 dark:bg-violet-950/25 dark:text-violet-200"><Layers3 className="mr-1.5 inline h-4 w-4" />The configurable CPG framework uses the selected Sector Focus / Sub-segment and falls back to sector/category questions where needed.</div> : null}
            <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><label className="field-label mb-0">Categories / framework sections</label><div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => setSelected([...categories])}><Check className="mr-1 h-3.5 w-3.5" />Select all</Button><Button size="sm" variant="ghost" onClick={() => setSelected([])}><X className="mr-1 h-3.5 w-3.5" />Clear</Button></div></div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{categories.map((category) => <button key={category} type="button" onClick={() => toggle(category)} className={`rounded-lg border p-3 text-left transition ${selected.includes(category) ? "border-primary bg-accent/70" : "bg-card hover:border-primary/30"}`}><div className="flex items-start justify-between gap-2"><span className="flex items-start gap-2"><span className="font-mono text-[0.68rem] font-bold text-primary">{categoryNumbers[category]}</span><span className="text-xs font-semibold leading-5">{category}</span></span>{selected.includes(category) ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}</div><div className="mt-2"><PriorityBadge priority={priorityMatrix[form.sector][category]} /></div></button>)}</div></div>
          </CardContent></Card>

          <Card id="architecture-context" className="overflow-hidden border-t-2 border-t-cyan-500"><CardHeader className="bg-cyan-50/60 pb-3 dark:bg-cyan-950/20"><CardTitle className="flex items-center gap-2"><Layers3 className="h-4 w-4 text-cyan-700" />Architecture Context</CardTitle></CardHeader><CardContent className="space-y-4 pt-4">
            <div className="grid gap-2 sm:grid-cols-3">{(["existing", "create", "none"] as ArchitectureChoice[]).map((choice) => <button key={choice} type="button" onClick={() => { setArchitectureChoice(choice); if (choice === "none") setArchitectureProfileId(undefined); }} className={`rounded-lg border p-3 text-left text-xs font-semibold transition ${architectureChoice === choice ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/25" : "bg-card"}`}>{choice === "existing" ? "Use existing client profile" : choice === "create" ? "Create a new profile" : "Continue without profile"}</button>)}</div>
            {architectureChoice !== "none" ? <ClientArchitectureProfile profileId={architectureProfileId} referenceArchitectureId={referenceArchitectureId} clientName={form.clientName} siteName={form.siteName} sector={form.sector} region={form.region} country={form.country} onProfileIdChange={setArchitectureProfileId} compact /> : <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">Architecture mapping is optional. The assessment can continue without forcing a reference architecture onto the client.</p>}
            <div><label className="field-label">Reference architecture</label><Select value={referenceArchitectureId} onChange={(event) => setReferenceArchitectureId(event.target.value)}><option value="">No reference architecture</option>{referenceArchitectures.map((reference) => <option key={reference.id} value={reference.id}>{reference.provider} · {reference.name}{reference.version ? ` · ${reference.version}` : ""}{reference.active ? " · Active" : ""}</option>)}</Select><p className="mt-1 text-[0.7rem] text-muted-foreground">Current-state client content remains separate from the selected configurable reference template.</p></div>
          </CardContent></Card>

          <Card className="overflow-hidden border-t-2 border-t-amber-500"><CardHeader className="bg-amber-50/60 pb-3 dark:bg-amber-950/20"><div className="flex items-center justify-between"><CardTitle className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-amber-700" />Commercial Details <span className="font-normal text-muted-foreground">(optional)</span></CardTitle><label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={commercialEnabled} onChange={(event) => setCommercialEnabled(event.target.checked)} className="h-4 w-4 accent-amber-700" />Capture offer</label></div></CardHeader>{commercialEnabled ? <CardContent className="grid gap-3 pt-4 sm:grid-cols-2"><div className="sm:col-span-2"><label className="field-label">Offer title</label><Input value={commercial.offerTitle} onChange={(event) => setCommercial({ ...commercial, offerTitle: event.target.value })} /></div><div><label className="field-label">Offer value in AED</label><Input type="number" min="0" value={commercial.offerValueAED} onChange={(event) => setCommercial({ ...commercial, offerValueAED: Math.max(0, Number(event.target.value)) })} /></div><div><label className="field-label">Commercial stage</label><Select value={commercial.currentStage} onChange={(event) => setCommercial({ ...commercial, currentStage: event.target.value as CommercialStage })}><option>Submitted</option><option>Transferred</option><option>Translated</option></Select></div><div><label className="field-label">Submitted date</label><Input type="date" value={commercial.submittedAt} onChange={(event) => setCommercial({ ...commercial, submittedAt: event.target.value })} /></div>{commercial.currentStage !== "Submitted" ? <div><label className="field-label">Transferred date</label><Input type="date" value={commercial.transferredAt} onChange={(event) => setCommercial({ ...commercial, transferredAt: event.target.value })} /></div> : null}{commercial.currentStage === "Translated" ? <div><label className="field-label">Translated date</label><Input type="date" value={commercial.translatedAt} onChange={(event) => setCommercial({ ...commercial, translatedAt: event.target.value })} /></div> : null}<div className="sm:col-span-2"><label className="field-label">Commercial notes</label><Textarea value={commercial.notes} onChange={(event) => setCommercial({ ...commercial, notes: event.target.value })} /></div></CardContent> : null}</Card>

          <Card>
            <CardHeader><CardTitle>Custom questions before starting</CardTitle></CardHeader>
            <CardContent>
              <div className="grid gap-2 sm:grid-cols-[220px_1fr_auto]">
                <Select value={customCategory} onChange={(event) => setCustomCategory(event.target.value as CategoryName)}>
                  {categories.map((item) => <option key={item}>{item}</option>)}
                </Select>
                <Input value={customText} onChange={(event) => setCustomText(event.target.value)} placeholder="Add a customer-specific question…" />
                <Button onClick={addCustom} aria-label="Add custom question"><Plus className="h-4 w-4" /></Button>
              </div>
              <div className="mt-3 space-y-2">
                {Object.entries(customQuestions).flatMap(([category, questions]) =>
                  (questions ?? []).map((question) => (
                    <div key={question.id} className="flex items-center gap-2 rounded-lg border bg-muted/25 p-3 text-xs">
                      <Badge variant="secondary">{category}</Badge>
                      <span className="font-mono text-[0.68rem] text-primary">{question.code}</span>
                      <span className="flex-1">{question.text}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setCustomQuestions({
                          ...customQuestions,
                          [category]: (customQuestions[category as CategoryName] ?? []).filter((item) => item.id !== question.id),
                        })}
                        aria-label={`Remove ${question.code}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )),
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start"><Card className="overflow-hidden border-teal-200/70 dark:border-teal-900/60"><div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500" /><CardHeader><CardTitle>Assessment summary</CardTitle></CardHeader><CardContent className="space-y-3"><div className="rounded-lg bg-muted/35 p-3"><p className="text-[0.72rem] uppercase tracking-wide text-muted-foreground">Scope</p><p className="mt-1 text-sm font-semibold">{form.mode}</p><p className="mt-1 text-xs text-muted-foreground">{form.sector}{form.sectorFocus ? ` · ${form.sectorFocus}` : " · No specific focus"}</p></div><div><p className="text-xs font-semibold">Selected categories</p><div className="mt-2 flex flex-wrap gap-2">{selected.length ? selected.map((item) => <Badge key={item} variant="outline">{categoryNumbers[item]}. {item}</Badge>) : <span className="text-xs text-red-600">No categories selected</span>}</div></div><div className="rounded-lg border p-3 text-xs leading-5 text-muted-foreground">The assessment preserves exact question codes, text, criteria, architecture tags, and count at creation. Later Admin edits affect new assessments only.</div>{message ? <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">{message}</p> : null}<Button className="w-full" size="lg" onClick={start}><ClipboardList className="mr-2 h-4 w-4" />Start Assessment</Button><Button className="w-full" variant="ghost" size="sm" onClick={() => { setSelected(categories.filter((category) => priorityMatrix[form.sector][category] === "High")); setCustomQuestions({}); }}><RotateCcw className="mr-1.5 h-3.5 w-3.5" />Reset suggested scope</Button></CardContent></Card></aside>
      </div>
    </div>
  );
}
