import * as React from "react";
import { ChevronDown, ChevronUp, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { defaultCpgFramework } from "@/data/cpgFramework";
import { uid } from "@/lib/utils";
import type { AssessmentQuestion, CpgFrameworkConfig } from "@/types";
import { getCpgFrameworkConfig, setStored, storageKeys } from "@/services/storageService";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export default function CpgScorecardFramework({ compact = false }: { compact?: boolean }) {
  const [framework, setFramework] = React.useState<CpgFrameworkConfig>(() => getCpgFrameworkConfig());
  const [activeSubSegment, setActiveSubSegment] = React.useState(framework.subSegments[0]?.id ?? "");
  const [openSection, setOpenSection] = React.useState(framework.subSegments[0]?.sections[0]?.id ?? "");
  const [message, setMessage] = React.useState("");
  const active = framework.subSegments.find((item) => item.id === activeSubSegment) ?? framework.subSegments[0];

  const updateFramework = (next: CpgFrameworkConfig) => {
    setFramework(next);
    setMessage("");
  };

  const updateSection = (sectionId: string, updater: (questions: AssessmentQuestion[]) => AssessmentQuestion[]) => {
    updateFramework({
      ...framework,
      subSegments: framework.subSegments.map((sub) => sub.id !== active.id ? sub : {
        ...sub,
        sections: sub.sections.map((section) => section.id !== sectionId ? section : { ...section, questions: updater(section.questions) }),
      }),
    });
  };

  const save = () => {
    const valid = framework.subSegments.every((sub) => sub.sections.every((section) => section.questions.length >= 1 && section.questions.every((question) => question.text.trim())));
    if (!valid) {
      setMessage("Every configured section needs at least one non-empty question.");
      return;
    }
    setStored(storageKeys.cpgFramework, framework);
    setMessage("CPG framework saved locally.");
  };

  const addSubSegment = () => {
    const name = `Custom segment ${framework.subSegments.length + 1}`;
    const template = clone(defaultCpgFramework.subSegments[0]);
    template.id = uid("cpg-subsegment");
    template.name = name;
    template.sections = template.sections.map((section) => ({ ...section, id: uid("cpg-section"), questions: section.questions.map((question) => ({ ...question, id: uid("cpg-question") })) }));
    const next = { ...framework, subSegments: [...framework.subSegments, template] };
    setFramework(next);
    setActiveSubSegment(template.id);
    setOpenSection(template.sections[0]?.id ?? "");
  };

  const removeSubSegment = () => {
    if (framework.subSegments.length <= 1 || !active) return;
    const next = framework.subSegments.filter((item) => item.id !== active.id);
    setFramework({ ...framework, subSegments: next });
    setActiveSubSegment(next[0].id);
    setOpenSection(next[0].sections[0]?.id ?? "");
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div><CardTitle>CPG scorecard framework</CardTitle><p className="mt-1 text-xs leading-5 text-muted-foreground">Configure sub-segments, selectively enabled sections, default/optional/follow-up questions, evidence hints, and scoring applicability.</p></div>
          <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={addSubSegment}><Plus className="mr-1 h-3.5 w-3.5" />Sub-segment</Button><Button size="sm" variant="outline" disabled={framework.subSegments.length <= 1} onClick={removeSubSegment}><Trash2 className="mr-1 h-3.5 w-3.5" />Remove</Button><Button size="sm" onClick={save}><Save className="mr-1 h-3.5 w-3.5" />Save framework</Button></div>
        </div>
      </CardHeader>
      <CardContent>
        {active ? (
          <>
            <Tabs value={active.id} onValueChange={setActiveSubSegment}>
              <TabsList className="w-full justify-start">{framework.subSegments.map((sub) => <TabsTrigger key={sub.id} value={sub.id}>{sub.name}</TabsTrigger>)}</TabsList>
            </Tabs>
            <div className="mt-4 flex items-center gap-3"><label className="field-label mb-0 w-28">CPG focus name</label><Input value={active.name} onChange={(event) => updateFramework({ ...framework, subSegments: framework.subSegments.map((sub) => sub.id === active.id ? { ...sub, name: event.target.value } : sub) })} /></div>
            <div className="mt-4 space-y-2">
              {active.sections.map((section) => {
                const open = openSection === section.id;
                return (
                  <div key={section.id} className="rounded-lg border bg-muted/20">
                    <div className="flex items-center gap-2 p-3">
                      <button type="button" onClick={() => setOpenSection(open ? "" : section.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-primary">{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{section.name}</span><span className="text-[0.72rem] text-muted-foreground">{section.questions.length} question{section.questions.length === 1 ? "" : "s"}</span></span></button>
                      <Badge variant={section.enabled ? "success" : "outline"}>{section.enabled ? "Selected by default" : "Optional"}</Badge>
                      <Button size="sm" variant="ghost" onClick={() => updateFramework({ ...framework, subSegments: framework.subSegments.map((sub) => sub.id !== active.id ? sub : { ...sub, sections: sub.sections.map((row) => row.id === section.id ? { ...row, enabled: !row.enabled } : row) }) })}>{section.enabled ? "Disable" : "Enable"}</Button>
                    </div>
                    {open ? (
                      <div className="border-t p-3">
                        <div className="space-y-2">
                          {section.questions.map((question, index) => (
                            <div key={question.id} className="grid gap-2 rounded-lg border bg-card p-3 lg:grid-cols-[34px_1fr_150px_36px] lg:items-center">
                              <span className="text-center text-xs font-semibold text-muted-foreground">{index + 1}</span>
                              <Input value={question.text} aria-label={`Question ${index + 1}`} onChange={(event) => updateSection(section.id, (questions) => questions.map((item) => item.id === question.id ? { ...item, text: event.target.value } : item))} />
                              <Select value={question.kind ?? "default"} aria-label="Question type" onChange={(event) => updateSection(section.id, (questions) => questions.map((item) => item.id === question.id ? { ...item, kind: event.target.value as AssessmentQuestion["kind"] } : item))}><option value="default">Default</option><option value="optional">Optional</option><option value="follow-up">Follow-up</option></Select>
                              <Button size="icon" variant="ghost" disabled={section.questions.length <= 1} onClick={() => updateSection(section.id, (questions) => questions.filter((item) => item.id !== question.id))} aria-label="Delete question"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => updateSection(section.id, (questions) => [...questions, { id: uid("cpg-question"), text: "New configurable CPG question", tags: [active.name, String(section.name)], source: "cpg", kind: "optional", followUpPrompts: [], evidenceHints: [] }])}><Plus className="mr-1 h-3.5 w-3.5" />Add question</Button>
                          <Button size="sm" variant="ghost" onClick={() => {
                            const defaultSub = defaultCpgFramework.subSegments.find((sub) => sub.name === active.name) ?? defaultCpgFramework.subSegments[0];
                            const defaultSection = defaultSub.sections.find((row) => row.name === section.name) ?? defaultCpgFramework.subSegments[0].sections.find((row) => row.name === section.name);
                            if (defaultSection) updateSection(section.id, () => clone(defaultSection.questions).map((question) => ({ ...question, id: uid("cpg-question") })));
                          }}><RotateCcw className="mr-1 h-3.5 w-3.5" />Reset section</Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
        {message ? <p className={`mt-3 rounded-lg px-3 py-2 text-xs ${message.includes("saved") ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"}`}>{message}</p> : null}
        {!compact ? <p className="mt-3 text-[0.72rem] leading-5 text-muted-foreground">Saved framework changes affect new CPG assessments. Existing assessments retain the exact sections and questions captured at creation.</p> : null}
      </CardContent>
    </Card>
  );
}
