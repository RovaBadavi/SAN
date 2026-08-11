import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FileCheck2,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  SkipForward,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatPriorityLabel } from "@/lib/utils";
import type { Assessment, AssessmentCategory, AssessmentQuestion, CategoryName } from "@/types";
import { getCategoryScore } from "@/services/scoringService";

const collapseKey = "sanPageSidebarCollapsed";

const categoryAccents: Record<CategoryName, { rail: string; active: string; icon: string }> = {
  "Operational Excellence": { rail: "border-emerald-400", active: "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-100", icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
  Quality: { rail: "border-teal-400", active: "bg-teal-50 text-teal-900 dark:bg-teal-950/35 dark:text-teal-100", icon: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300" },
  "Asset Management": { rail: "border-cyan-400", active: "bg-cyan-50 text-cyan-900 dark:bg-cyan-950/35 dark:text-cyan-100", icon: "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300" },
  "Change Management": { rail: "border-blue-400", active: "bg-blue-50 text-blue-900 dark:bg-blue-950/35 dark:text-blue-100", icon: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  "Data Management": { rail: "border-indigo-400", active: "bg-indigo-50 text-indigo-900 dark:bg-indigo-950/35 dark:text-indigo-100", icon: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" },
  "AI Technologies": { rail: "border-violet-400", active: "bg-violet-50 text-violet-900 dark:bg-violet-950/35 dark:text-violet-100", icon: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300" },
  Cybersecurity: { rail: "border-rose-400", active: "bg-rose-50 text-rose-900 dark:bg-rose-950/35 dark:text-rose-100", icon: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300" },
  "WEF Assessment": { rail: "border-amber-400", active: "bg-amber-50 text-amber-900 dark:bg-amber-950/35 dark:text-amber-100", icon: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
};

const questionTitle = (question: AssessmentQuestion) => question.title?.trim() || question.text.split(/[?.!]/)[0]?.trim() || "Assessment question";
const reviewed = (question: AssessmentQuestion) => typeof question.score === "number" || Boolean(question.skipped && question.skipReason?.trim());

function QuestionIndicators({ question }: { question: AssessmentQuestion }) {
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1">
      {typeof question.score === "number" ? <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.62rem] font-bold text-primary-foreground" aria-label={`Score ${question.score}`}>{question.score}</span> : null}
      {question.evidence?.trim() ? <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" aria-label="Evidence captured" /> : null}
      {question.transcriptSegmentIds?.length ? <MessageSquareText className="h-3.5 w-3.5 text-blue-600" aria-label="Transcript linked" /> : null}
      {question.skipped ? <SkipForward className="h-3.5 w-3.5 text-amber-600" aria-label="Question skipped" /> : reviewed(question) ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-label="Question reviewed" /> : <Circle className="h-3 w-3 text-muted-foreground/60" aria-label="Question not reviewed" />}
    </span>
  );
}

function CategoryGroup({
  category,
  expanded,
  collapsed,
  activeQuestionId,
  onToggle,
  onSelect,
  registerActive,
}: {
  category: AssessmentCategory;
  expanded: boolean;
  collapsed: boolean;
  activeQuestionId: string;
  onToggle: () => void;
  onSelect: (question: AssessmentQuestion, category: AssessmentCategory) => void;
  registerActive: (node: HTMLButtonElement | null) => void;
}) {
  const score = getCategoryScore(category);
  const complete = category.questions.filter(reviewed).length;
  const accent = categoryAccents[category.name];
  const activeCategory = category.questions.some((question) => question.id === activeQuestionId);

  if (collapsed) {
    return (
      <div className="relative px-1.5 py-1">
        <button
          type="button"
          title={`${category.name} · ${complete}/${category.questions.length} reviewed · ${formatPriorityLabel(category.priority)}`}
          onClick={() => {
            const active = category.questions.find((question) => question.id === activeQuestionId) ?? category.questions[0];
            if (active) onSelect(active, category);
          }}
          className={cn("flex h-10 w-full items-center justify-center rounded-lg border-l-2 transition hover:bg-accent focus-visible:ring-2", accent.rail, activeCategory ? accent.active : "text-muted-foreground")}
          aria-label={category.name}
        >
          <span className={cn("flex h-7 w-7 items-center justify-center rounded-md text-[0.68rem] font-bold", accent.icon)}>{category.questions[0]?.code?.split(".")[0] ?? "•"}</span>
        </button>
        {complete ? <span className="pointer-events-none absolute bottom-0.5 right-1.5 h-2 w-2 rounded-full border border-card bg-emerald-500" /> : null}
      </div>
    );
  }

  return (
    <div className={cn("border-l-2", accent.rail)}>
      <button type="button" onClick={onToggle} className={cn("flex w-full items-start gap-2 px-3 py-2.5 text-left transition hover:bg-muted/55", activeCategory && "bg-muted/40")}>
        <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[0.68rem] font-bold", accent.icon)}>{category.questions[0]?.code?.split(".")[0] ?? "•"}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2"><span className="text-xs font-semibold leading-5">{category.name}</span>{expanded ? <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0" />}</span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.65rem] text-muted-foreground"><span>{complete}/{category.questions.length} reviewed</span><span>·</span><span>{score === null ? "Not scored" : `${score.toFixed(1)} / 5`}</span><span>·</span><span>{formatPriorityLabel(category.priority)}</span></span>
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary transition-[width]" style={{ width: `${category.questions.length ? (complete / category.questions.length) * 100 : 0}%` }} /></span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {expanded ? <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="space-y-0.5 px-2 pb-2">
          {category.questions.map((question) => {
            const active = question.id === activeQuestionId;
            return <button key={question.id} ref={active ? registerActive : undefined} type="button" onClick={() => onSelect(question, category)} className={cn("flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-[0.72rem] transition hover:bg-muted/55", active ? accent.active : "text-muted-foreground")} aria-current={active ? "true" : undefined}>
              <span className="mt-0.5 shrink-0 font-mono text-[0.66rem] font-bold text-foreground">{question.code ?? "—"}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{questionTitle(question)}</span>
              <QuestionIndicators question={question} />
            </button>;
          })}
        </div></motion.div> : null}
      </AnimatePresence>
    </div>
  );
}

function NavigatorContent({ assessment, activeQuestionId, onSelectQuestion, collapsed, onCollapsedChange, closeMobile }: {
  assessment: Assessment;
  activeQuestionId: string;
  onSelectQuestion: (questionId: string, categoryId: string) => void;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  closeMobile?: () => void;
}) {
  const activeCategory = assessment.categories.find((category) => category.questions.some((question) => question.id === activeQuestionId));
  const [expandedCategories, setExpandedCategories] = React.useState<Set<string>>(() => new Set(activeCategory ? [activeCategory.id] : assessment.categories.slice(0, 1).map((category) => category.id)));
  const activeRowRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    if (!activeCategory) return;
    setExpandedCategories((current) => current.has(activeCategory.id) ? current : new Set([...current, activeCategory.id]));
  }, [activeCategory?.id]);

  React.useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeQuestionId, collapsed]);

  const select = (question: AssessmentQuestion, category: AssessmentCategory) => {
    onSelectQuestion(question.id, category.id);
    closeMobile?.();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex shrink-0 items-center border-b p-2", collapsed ? "justify-center" : "justify-between gap-2 px-3")}>
        {!collapsed ? <div className="min-w-0"><p className="truncate text-xs font-semibold">Assessment scorecard</p><p className="text-[0.65rem] text-muted-foreground">Categories and questions</p></div> : null}
        <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={() => onCollapsedChange(!collapsed)} aria-label={collapsed ? "Expand question navigation" : "Collapse question navigation"} title={collapsed ? "Expand question navigation" : "Collapse question navigation"}>{collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</Button>
      </div>
      <div className="compact-scrollbar min-h-0 flex-1 overflow-y-auto py-1">
        {assessment.categories.map((category) => <CategoryGroup key={category.id} category={category} expanded={expandedCategories.has(category.id)} collapsed={collapsed} activeQuestionId={activeQuestionId} onToggle={() => setExpandedCategories((current) => { const next = new Set(current); if (next.has(category.id)) next.delete(category.id); else next.add(category.id); return next; })} onSelect={select} registerActive={(node) => { activeRowRef.current = node; }} />)}
      </div>
      {!collapsed ? <div className="shrink-0 border-t p-3 text-[0.68rem] leading-5 text-muted-foreground"><div className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-primary" />Scores, evidence, and transcript links stay local.</div></div> : null}
    </div>
  );
}

export default function AssessmentQuestionNavigator({ assessment, activeQuestionId, onSelectQuestion, collapsed: controlledCollapsed, onCollapsedChange }: {
  assessment: Assessment;
  activeQuestionId: string;
  onSelectQuestion: (questionId: string, categoryId: string) => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}) {
  const [internalCollapsed, setInternalCollapsed] = React.useState(() => localStorage.getItem(collapseKey) === "true");
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const setCollapsed = (value: boolean) => {
    localStorage.setItem(collapseKey, String(value));
    setInternalCollapsed(value);
    onCollapsedChange?.(value);
  };

  return (
    <>
      <div className="mb-3 flex items-center justify-between rounded-xl border bg-card p-2 lg:hidden">
        <Button size="sm" variant="outline" onClick={() => setMobileOpen(true)}><Menu className="mr-2 h-4 w-4" />Page questions</Button>
        <Badge variant="secondary">{assessment.categories.flatMap((category) => category.questions).length} questions</Badge>
      </div>

      <motion.aside animate={{ width: collapsed ? 58 : 280 }} transition={{ duration: 0.2, ease: "easeOut" }} className="no-print sticky top-[78px] hidden h-[calc(100vh-94px)] shrink-0 overflow-hidden rounded-xl border border-emerald-200/80 bg-card/95 shadow-card backdrop-blur lg:block dark:border-emerald-900/70" aria-label="Assessment question navigation">
        <NavigatorContent assessment={assessment} activeQuestionId={activeQuestionId} onSelectQuestion={onSelectQuestion} collapsed={collapsed} onCollapsedChange={setCollapsed} />
      </motion.aside>

      <AnimatePresence>
        {mobileOpen ? <><motion.button type="button" aria-label="Close question navigation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-black/45 lg:hidden" onClick={() => setMobileOpen(false)} /><motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.22 }} className="fixed inset-y-0 left-0 z-[71] w-[min(88vw,340px)] border-r bg-card shadow-2xl lg:hidden"><div className="flex h-14 items-center justify-between border-b px-3"><p className="text-sm font-semibold">Assessment questions</p><Button size="icon" variant="ghost" onClick={() => setMobileOpen(false)} aria-label="Close question navigation"><X className="h-4 w-4" /></Button></div><div className="h-[calc(100vh-56px)]"><NavigatorContent assessment={assessment} activeQuestionId={activeQuestionId} onSelectQuestion={onSelectQuestion} collapsed={false} onCollapsedChange={() => undefined} closeMobile={() => setMobileOpen(false)} /></div></motion.aside></> : null}
      </AnimatePresence>
    </>
  );
}
