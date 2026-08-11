import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Bot,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  Eye,
  Layers3,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getSectorFocusOptions } from "@/data/sectorSubSegments";
import { uid } from "@/lib/utils";
import type { ArchitectureLayer, AssessmentQuestion, CategoryName, QuestionBank, RatingValue, Sector, SubSegmentQuestionBank } from "@/types";
import { architectureLayers, categories, categoryNumbers, sectors } from "@/types";
import { getIndustrySourceStatus } from "@/services/luminaWefIndustryService";
import {
  genericScoreCriteria,
  getQuestionBank,
  getQuestionCode,
  getQuestions,
  getSubSegmentQuestionBank,
  normalizeQuestionDefinition,
  resetQuestionCategory,
  saveQuestionCategory,
} from "@/services/questionBankService";
import { buildSearchIndex } from "@/services/searchIndexService";
import { getDiscoveryDefaultTopics, getTheme, setStored, setTheme, storageKeys } from "@/services/storageService";
import CpgScorecardFramework from "./CpgScorecardFramework";
import ReferenceArchitectureAdmin from "./ReferenceArchitectureAdmin";
import { PageHeader } from "./shared";

const assistantSuggestions: Record<string, string[]> = {
  "Suggest questions": ["How is ownership for this capability defined and reviewed?", "What recent evidence shows the practice works consistently?"],
  "Make questions more strategic": ["How does this capability influence strategic value, resilience, and investment decisions?"],
  "Make questions more operational": ["How is this practice used during daily operations and exception handling?"],
  "Make questions easier for workshop": ["What happens today when this process does not work as expected?"],
  "Suggest evidence-based questions": ["Which records, metrics, or recent examples demonstrate the current level of practice?"],
  "Suggest follow-up questions": ["Who owns the next improvement, and what would prove progress?"],
  "Suggest CPG/F&B questions": ["How are line performance, quality events, and production planning signals connected for decisions?"],
};

const categoryTones: Record<CategoryName, string> = {
  "Operational Excellence": "border-emerald-300 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20",
  Quality: "border-teal-300 bg-teal-50/60 dark:border-teal-900 dark:bg-teal-950/20",
  "Asset Management": "border-cyan-300 bg-cyan-50/60 dark:border-cyan-900 dark:bg-cyan-950/20",
  "Change Management": "border-blue-300 bg-blue-50/60 dark:border-blue-900 dark:bg-blue-950/20",
  "Data Management": "border-indigo-300 bg-indigo-50/60 dark:border-indigo-900 dark:bg-indigo-950/20",
  "AI Technologies": "border-violet-300 bg-violet-50/60 dark:border-violet-900 dark:bg-violet-950/20",
  Cybersecurity: "border-rose-300 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/20",
  "WEF Assessment": "border-amber-300 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/20",
};

const splitLines = (value: string) => value.split("\n").map((item) => item.trim()).filter(Boolean);

function QuestionPreview({ question, code, category }: { question: AssessmentQuestion; code: string; category: CategoryName }) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-card p-4 dark:border-emerald-900/70 dark:from-emerald-950/25 dark:to-card">
      <div className="flex items-start gap-3"><span className="rounded-lg bg-emerald-700 px-2.5 py-2 font-mono text-xs font-bold text-white">{code}</span><div><p className="text-sm font-semibold">{question.title || "Question title"}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{question.text || "Question text"}</p><div className="mt-2 flex gap-1.5"><Badge variant="outline">{category}</Badge><Badge variant="secondary">{question.kind ?? "default"}</Badge></div></div></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-5">{([1, 2, 3, 4, 5] as RatingValue[]).map((rating) => <div key={rating} className="rounded-lg border bg-card p-2"><p className="text-xs font-bold">{rating}</p><p className="mt-1 line-clamp-3 text-[0.66rem] leading-4 text-muted-foreground">{question.scoreCriteria?.[rating] ?? genericScoreCriteria[rating]}</p></div>)}</div>
      <div className="mt-3 rounded-lg bg-blue-50/70 p-3 dark:bg-blue-950/20"><p className="text-[0.7rem] font-semibold">Assessment prompts</p><ul className="mt-1 space-y-1 text-[0.68rem] text-muted-foreground">{(question.assessmentPrompts ?? []).map((prompt) => <li key={prompt}>• {prompt}</li>)}</ul></div>
    </div>
  );
}

export default function AdminConfiguration({ embedded = false }: { embedded?: boolean }) {
  const [sector, setSector] = React.useState<Sector>("MMM");
  const [sectorFocus, setSectorFocus] = React.useState("");
  const [category, setCategory] = React.useState<CategoryName>("Operational Excellence");
  const [bank, setBank] = React.useState<QuestionBank>(() => getQuestionBank());
  const [focusedBank, setFocusedBank] = React.useState<SubSegmentQuestionBank>(() => getSubSegmentQuestionBank());
  const [theme, setThemeState] = React.useState<"light" | "dark">(getTheme());
  const [agenda, setAgenda] = React.useState<string[]>(() => getDiscoveryDefaultTopics());
  const [message, setMessage] = React.useState("");
  const [assistantText, setAssistantText] = React.useState("Choose a prompt to draft configurable questions. Suggestions remain local until applied and saved.");
  const [expandedQuestionId, setExpandedQuestionId] = React.useState<string>();
  const [previewQuestionId, setPreviewQuestionId] = React.useState<string>();
  const focusOptions = getSectorFocusOptions(sector);
  const hasFocusedOverride = Boolean(sectorFocus && focusedBank[sector]?.[sectorFocus]?.[category]?.length);
  const questions = sectorFocus
    ? focusedBank[sector]?.[sectorFocus]?.[category] ?? getQuestions(sector, category, sectorFocus)
    : bank[sector]?.[category] ?? [];

  const updateQuestions = (next: AssessmentQuestion[]) => {
    const normalized = next.map((question, index) => normalizeQuestionDefinition(question, category, index, { preserveCode: false, sector, subSegment: sectorFocus || undefined, source: question.source ?? "admin" }));
    if (sectorFocus) {
      setFocusedBank((current) => ({ ...current, [sector]: { ...(current[sector] ?? {}), [sectorFocus]: { ...(current[sector]?.[sectorFocus] ?? {}), [category]: normalized } } }));
    } else {
      setBank((current) => ({ ...current, [sector]: { ...current[sector], [category]: normalized } }));
    }
    setMessage("");
  };

  const patchQuestion = (id: string, patch: Partial<AssessmentQuestion>) => updateQuestions(questions.map((question) => question.id === id ? { ...question, ...patch } : question));

  const save = () => {
    if (!questions.length || questions.some((question) => !question.title?.trim() || !question.text.trim())) {
      setMessage("Keep at least one question with a non-empty title and full question text.");
      return;
    }
    saveQuestionCategory(sector, category, questions, sectorFocus || undefined);
    setBank(getQuestionBank());
    setFocusedBank(getSubSegmentQuestionBank());
    setMessage(`${sectorFocus ? `${sectorFocus} question override` : "Sector question bank"} saved locally.`);
  };

  const reset = () => {
    resetQuestionCategory(sector, category, sectorFocus || undefined);
    setBank(getQuestionBank());
    setFocusedBank(getSubSegmentQuestionBank());
    setMessage(`${sectorFocus ? `${sectorFocus} questions` : "Selected category"} reset to default.`);
  };

  const applyTheme = (next: "light" | "dark") => {
    setThemeState(next);
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const applyAssistant = () => {
    if (!assistantText || assistantText.startsWith("Choose")) return;
    const suggestions = assistantText.split("?").map((text) => text.trim()).filter(Boolean).map((text) => `${text}?`);
    updateQuestions([...questions, ...suggestions.map((text, index) => normalizeQuestionDefinition({ id: uid("admin-question"), title: `Suggested question ${questions.length + index + 1}`, text, source: "admin", kind: "optional" }, category, questions.length + index, { sector, subSegment: sectorFocus || undefined, source: "admin" }))]);
  };

  const addQuestion = () => {
    const next = normalizeQuestionDefinition({ id: uid("admin-question"), title: "New assessment question", text: "How is this capability currently performed, governed, and evidenced?", source: "admin", kind: "default" }, category, questions.length, { sector, subSegment: sectorFocus || undefined, source: "admin" });
    updateQuestions([...questions, next]);
    setExpandedQuestionId(next.id);
  };

  const duplicateQuestion = (question: AssessmentQuestion, index: number) => {
    const copy = normalizeQuestionDefinition({ ...question, id: uid("admin-question"), code: undefined, title: `${question.title ?? "Question"} copy` }, category, index + 1, { sector, subSegment: sectorFocus || undefined, source: "admin" });
    const next = [...questions];
    next.splice(index + 1, 0, copy);
    updateQuestions(next);
    setExpandedQuestionId(copy.id);
  };

  const toggleArchitectureTag = (question: AssessmentQuestion, tag: ArchitectureLayer) => {
    const current = new Set(question.architectureTags ?? []);
    if (current.has(tag)) current.delete(tag); else current.add(tag);
    patchQuestion(question.id, { architectureTags: [...current] });
  };

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const searchDocumentCount = buildSearchIndex().length;

  const content = (
    <div className={embedded ? "mt-5 space-y-7" : "space-y-7"}>
      <section id="configuration-overview" className="scroll-mt-24">
        <div className="mb-3"><p className="section-kicker">Configuration shortcuts</p><h2 className="section-heading mt-1">Workspace controls</h2><p className="muted-copy mt-1">Categories configured: 8 · Variable question counts · Architecture-aware scorecards.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: Settings2, title: "Question banks", text: "Configure eight categories, criteria, prompts, and architecture tags.", id: "admin-question-bank", tone: "border-t-violet-500 bg-violet-50/55 dark:bg-violet-950/20" },
            { icon: Layers3, title: "Sector frameworks", text: "Manage CPG and reusable reference architecture templates.", id: "sector-frameworks", tone: "border-t-emerald-500 bg-emerald-50/55 dark:bg-emerald-950/20" },
            { icon: Sparkles, title: "Discovery defaults", text: "Set the standard workshop agenda and capture structure.", id: "discovery-defaults", tone: "border-t-amber-500 bg-amber-50/55 dark:bg-amber-950/20" },
            { icon: Palette, title: "Appearance & Display", text: "Control local workspace appearance and theme.", id: "appearance-display", tone: "border-t-slate-500 bg-slate-50/65 dark:bg-slate-900/35" },
          ].map((item) => <button key={item.title} type="button" onClick={() => scrollTo(item.id)} className={`cursor-pointer rounded-xl border border-t-2 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring ${item.tone}`}><div className="flex items-start gap-3 p-4"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-card/80 text-primary"><item.icon className="h-4 w-4" /></span><div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{item.text}</p></div></div></button>)}
        </div>
      </section>

      <section id="admin-question-bank" className="scroll-mt-24 space-y-3">
        <Card className="overflow-hidden border-t-2 border-t-violet-500">
          <CardHeader className="bg-violet-50/65 pb-3 dark:bg-violet-950/20"><div className="flex flex-wrap items-center justify-between gap-2"><div><CardTitle>Question configuration</CardTitle><p className="mt-1 text-xs text-muted-foreground">Configure rich scorecards by sector, category, and optional Sector Focus / Sub-segment.</p></div><Badge variant="secondary">8 category cards</Badge></div></CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-3 md:grid-cols-3"><div><label className="field-label">Sector</label><Select value={sector} onChange={(event) => { setSector(event.target.value as Sector); setSectorFocus(""); setMessage(""); }}>{sectors.map((item) => <option key={item}>{item}</option>)}</Select></div><div><label className="field-label">Sector Focus / Sub-segment <span className="font-normal text-muted-foreground">(optional)</span></label><Select value={sectorFocus} onChange={(event) => { setSectorFocus(event.target.value); setMessage(""); }}><option value="">Sector-wide questions</option>{focusOptions.map((item) => <option key={item}>{item}</option>)}</Select></div><div className="rounded-lg border bg-muted/30 p-3"><p className="text-[0.7rem] uppercase tracking-wide text-muted-foreground">Current source</p><div className="mt-1 flex items-center justify-between gap-2"><span className="text-xs font-semibold">{sector} · {sectorFocus || "Sector-wide"}</span><Badge variant={hasFocusedOverride ? "info" : "outline"}>{sectorFocus ? hasFocusedOverride ? "Focus override" : "Inherited fallback" : "Sector bank"}</Badge></div></div></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{categories.map((item) => <button key={item} type="button" onClick={() => { setCategory(item); setExpandedQuestionId(undefined); setPreviewQuestionId(undefined); setMessage(""); }} className={`rounded-xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-sm ${categoryTones[item]} ${category === item ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}><div className="flex items-start justify-between gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-card/80 font-mono text-xs font-bold">{categoryNumbers[item]}</span><Badge variant="secondary">{getQuestions(sector, item, sectorFocus || undefined).length}</Badge></div><p className="mt-2 text-xs font-semibold leading-5">{item}</p></button>)}</div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-t-2 border-t-blue-500">
          <CardHeader className="bg-blue-50/60 pb-3 dark:bg-blue-950/20"><div className="flex flex-wrap items-center justify-between gap-2"><div><CardTitle>Variable question bank editor</CardTitle><p className="mt-1 text-xs text-muted-foreground">{sector} · {sectorFocus || "Sector-wide"} · {category}</p></div><div className="flex items-center gap-2"><Badge variant="outline">New assessments only</Badge><Badge variant="secondary">{questions.length} questions</Badge></div></div></CardHeader>
          <CardContent className="space-y-3 pt-4">
            {questions.map((question, index) => {
              const expanded = expandedQuestionId === question.id;
              const preview = previewQuestionId === question.id;
              const code = getQuestionCode(category, index + 1);
              return <div key={question.id} className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <div className="flex flex-wrap items-center gap-2 bg-blue-50/35 p-3 dark:bg-blue-950/10">
                  <button type="button" onClick={() => setExpandedQuestionId(expanded ? undefined : question.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="rounded-md bg-blue-700 px-2 py-1.5 font-mono text-[0.7rem] font-bold text-white">{code}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{question.title || `Question ${index + 1}`}</span><span className="mt-0.5 block truncate text-[0.68rem] text-muted-foreground">{question.text}</span></span>{expanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}</button>
                  <Badge variant="secondary">{question.kind ?? "default"}</Badge>
                  <div className="flex gap-1"><Button size="icon" variant="ghost" disabled={index === 0} onClick={() => { const next = [...questions]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; updateQuestions(next); }} aria-label="Move question up"><ArrowUp className="h-4 w-4" /></Button><Button size="icon" variant="ghost" disabled={index === questions.length - 1} onClick={() => { const next = [...questions]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; updateQuestions(next); }} aria-label="Move question down"><ArrowDown className="h-4 w-4" /></Button><Button size="icon" variant="ghost" onClick={() => duplicateQuestion(question, index)} aria-label="Duplicate question"><Copy className="h-4 w-4" /></Button><Button size="icon" variant="ghost" onClick={() => setPreviewQuestionId(preview ? undefined : question.id)} aria-label="Preview scorecard"><Eye className="h-4 w-4" /></Button><Button size="icon" variant="ghost" disabled={questions.length <= 1} onClick={() => updateQuestions(questions.filter((item) => item.id !== question.id))} aria-label="Delete question"><Trash2 className="h-4 w-4" /></Button></div>
                </div>
                {expanded ? <div className="space-y-4 border-t p-4">
                  <div className="grid gap-3 lg:grid-cols-[1fr_1fr_180px]"><div><label className="field-label">Question title</label><Input value={question.title ?? ""} onChange={(event) => patchQuestion(question.id, { title: event.target.value })} /></div><div><label className="field-label">Full question text</label><Textarea value={question.text} onChange={(event) => patchQuestion(question.id, { text: event.target.value })} className="min-h-[76px]" /></div><div><label className="field-label">Question status</label><Select value={question.kind ?? "default"} onChange={(event) => patchQuestion(question.id, { kind: event.target.value as AssessmentQuestion["kind"] })}><option value="default">Default</option><option value="optional">Optional</option><option value="follow-up">Follow-up</option></Select><p className="mt-2 text-[0.68rem] text-muted-foreground">Generated code: <strong className="font-mono text-foreground">{code}</strong></p></div></div>
                  <div className="grid gap-3 lg:grid-cols-2"><div><label className="field-label">Assessment prompts <span className="font-normal text-muted-foreground">(one per line)</span></label><Textarea value={(question.assessmentPrompts ?? []).join("\n")} onChange={(event) => patchQuestion(question.id, { assessmentPrompts: splitLines(event.target.value), followUpPrompts: splitLines(event.target.value) })} className="min-h-[120px]" /></div><div><label className="field-label">Evidence guidance</label><Textarea value={question.evidenceGuidance ?? ""} onChange={(event) => patchQuestion(question.id, { evidenceGuidance: event.target.value })} className="min-h-[120px]" placeholder="Documents, metrics, system records, screenshots, examples, or interview evidence…" /></div></div>
                  <div><label className="field-label">Score criteria</label><div className="grid gap-2 lg:grid-cols-5">{([1, 2, 3, 4, 5] as RatingValue[]).map((rating) => <div key={rating}><label className="mb-1 block text-[0.68rem] font-semibold">{rating} · {rating === 1 ? "Awareness" : rating === 2 ? "Basic" : rating === 3 ? "Standard" : rating === 4 ? "Advanced" : "Digital state of the art"}</label><Textarea value={question.scoreCriteria?.[rating] ?? genericScoreCriteria[rating]} onChange={(event) => patchQuestion(question.id, { scoreCriteria: { ...question.scoreCriteria, [rating]: event.target.value } })} className="min-h-[130px] text-[0.72rem]" /></div>)}</div></div>
                  <div><label className="field-label">Architecture layer tags <span className="font-normal text-muted-foreground">(optional)</span></label><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{architectureLayers.map((tag) => <label key={tag} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-[0.72rem] transition ${question.architectureTags?.includes(tag) ? "border-cyan-400 bg-cyan-50/65 dark:bg-cyan-950/25" : "bg-card"}`}><input type="checkbox" checked={Boolean(question.architectureTags?.includes(tag))} onChange={() => toggleArchitectureTag(question, tag)} className="mt-0.5 h-4 w-4 accent-cyan-700" /><span>{tag}</span></label>)}</div></div>
                  <div className="rounded-lg bg-muted/35 p-3 text-[0.72rem] text-muted-foreground"><strong className="text-foreground">Applicability:</strong> {sectorFocus ? `${sector} · ${sectorFocus}` : `${sector} sector-wide`}. Reordering changes generated numbering for new assessments; saved assessments retain their original codes.</div>
                </div> : null}
                {preview ? <div className="border-t p-4"><QuestionPreview question={question} code={code} category={category} /></div> : null}
              </div>;
            })}
            <div className="flex flex-wrap gap-2 border-t pt-4"><Button size="sm" variant="outline" onClick={addQuestion}><Plus className="mr-1 h-3.5 w-3.5" />Add question</Button><Button size="sm" onClick={save}><Save className="mr-1 h-3.5 w-3.5" />Save question bank</Button><Button size="sm" variant="ghost" onClick={reset}><RotateCcw className="mr-1 h-3.5 w-3.5" />Reset selected category</Button></div>
            {message ? <p className={`rounded-lg px-3 py-2 text-xs ${message.includes("saved") || message.includes("reset") ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"}`}>{message}</p> : null}
          </CardContent>
        </Card>
      </section>

      <div id="sector-frameworks" className="scroll-mt-24 space-y-4"><CpgScorecardFramework /><ReferenceArchitectureAdmin /></div>

      <section className="grid gap-3 xl:grid-cols-12">
        <Card id="discovery-defaults" className="scroll-mt-24 overflow-hidden border-t-2 border-t-amber-500 xl:col-span-7">
          <CardHeader className="bg-amber-50/60 pb-3 dark:bg-amber-950/20"><CardTitle>Discovery Workshop defaults</CardTitle></CardHeader>
          <CardContent className="pt-4"><div className="grid gap-2 sm:grid-cols-2">{agenda.map((topic, index) => <div key={`${index}-${topic}`} className="flex gap-2"><Input value={topic} aria-label={`Agenda topic ${index + 1}`} onChange={(event) => setAgenda(agenda.map((item, row) => row === index ? event.target.value : item))} /><Button size="icon" variant="ghost" disabled={agenda.length <= 1} onClick={() => setAgenda(agenda.filter((_, row) => row !== index))}><Trash2 className="h-4 w-4" /></Button></div>)}</div><div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => setAgenda([...agenda, "New agenda topic"])}><Plus className="mr-1 h-3.5 w-3.5" />Add topic</Button><Button size="sm" onClick={() => { setStored(storageKeys.discoveryDefaults, agenda.filter((topic) => topic.trim())); setMessage("Discovery Workshop defaults saved locally."); }}><Save className="mr-1 h-3.5 w-3.5" />Save defaults</Button></div></CardContent>
        </Card>
        <Card id="appearance-display" className="scroll-mt-24 overflow-hidden border-t-2 border-t-slate-500 xl:col-span-5">
          <CardHeader className="bg-slate-50/75 pb-3 dark:bg-slate-900/45"><CardTitle>Appearance & Display</CardTitle></CardHeader>
          <CardContent className="space-y-4 pt-4"><div className="flex items-center justify-between rounded-lg border bg-muted/25 p-4"><div><p className="text-sm font-semibold">Dark mode</p><p className="mt-1 text-xs text-muted-foreground">Controls local workspace appearance.</p></div><button type="button" role="switch" aria-checked={theme === "dark"} onClick={() => applyTheme(theme === "dark" ? "light" : "dark")} className={`relative h-7 w-12 rounded-full transition ${theme === "dark" ? "bg-primary" : "bg-muted-foreground/30"}`}><span className={`absolute top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-slate-700 shadow transition ${theme === "dark" ? "left-6" : "left-1"}`}>{theme === "dark" ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}</span></button></div><div className="flex items-center justify-between rounded-lg bg-muted/35 p-3"><span className="text-xs text-muted-foreground">Theme status</span><Badge variant={theme === "dark" ? "info" : "secondary"}>{theme === "dark" ? "Dark" : "Light"}</Badge></div></CardContent>
        </Card>
      </section>

      <section id="admin-storage" className="scroll-mt-24 grid gap-3 xl:grid-cols-12">
        <Card className="overflow-hidden border-t-2 border-t-emerald-500 xl:col-span-5">
          <CardHeader className="bg-emerald-50/60 pb-3 dark:bg-emerald-950/20"><CardTitle>Storage / source settings</CardTitle></CardHeader>
          <CardContent className="space-y-3 pt-4 text-xs"><div className="flex items-center justify-between rounded-lg border p-3"><div><p className="font-semibold">Engagement and architecture data</p><p className="mt-1 text-muted-foreground">Browser Local Storage</p></div><Badge variant="success">Local</Badge></div><div className="flex items-center justify-between rounded-lg border p-3"><div><p className="font-semibold">Industry intelligence</p><p className="mt-1 text-muted-foreground">Lumina / World Economic Forum</p></div><Badge variant="secondary">{getIndustrySourceStatus()}</Badge></div><div className="flex items-center justify-between rounded-lg border p-3"><div><p className="font-semibold">Search index</p><p className="mt-1 text-muted-foreground">Questions, architecture, commercial records, transcripts, and findings</p></div><Badge variant="info">{searchDocumentCount} records</Badge></div><div className="flex items-center justify-between rounded-lg border p-3"><div><p className="font-semibold">Meeting transcription</p><p className="mt-1 text-muted-foreground">Browser Web Speech API / manual editor</p></div><Badge variant="outline">Browser native</Badge></div><p className="leading-5 text-muted-foreground">No client names, sites, notes, transcripts, comments, architecture profiles, or assessment scores are sent to public sources by the app.</p></CardContent>
        </Card>
        <Card id="admin-assistant" className="scroll-mt-24 overflow-hidden border-t-2 border-t-violet-500 xl:col-span-7">
          <CardHeader className="bg-violet-50/60 pb-3 dark:bg-violet-950/20"><div className="flex items-center justify-between"><CardTitle className="flex items-center gap-2"><Bot className="h-4 w-4 text-violet-600" />Admin Question Assistant</CardTitle><Badge variant="secondary"><Sparkles className="mr-1 h-3 w-3" />Local templates</Badge></div></CardHeader>
          <CardContent className="space-y-3 pt-4"><div className="flex flex-wrap gap-2">{Object.keys(assistantSuggestions).map((prompt) => <button key={prompt} type="button" onClick={() => setAssistantText(assistantSuggestions[prompt].join(" "))} className="rounded-full border px-3 py-1.5 text-[0.72rem] font-medium transition hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/25">{prompt}</button>)}</div><Textarea value={assistantText} onChange={(event) => setAssistantText(event.target.value)} className="min-h-[100px]" /><Button size="sm" variant="outline" onClick={applyAssistant}>Apply to selected configuration</Button></CardContent>
        </Card>
      </section>
    </div>
  );

  if (embedded) return content;
  return <div className="page-shell"><PageHeader kicker="Admin" title="Admin Configuration Center" description="Manage rich question scorecards, sector-focus coverage, reference architectures, workshop defaults, local appearance, and safe optional source settings." />{content}</div>;
}
