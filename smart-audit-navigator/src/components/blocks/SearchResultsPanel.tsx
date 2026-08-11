import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Filter, Search, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { buildSearchIndex } from "@/services/searchIndexService";
import { detectRepeatedThemes, searchContextually } from "@/services/contextualSearchService";
import { formatDate } from "@/lib/utils";
import { navigate } from "@/lib/navigation";
import type { SearchResult } from "@/types";
import { sectors } from "@/types";

const resultTypes = ["Assessment", "Discovery Workshop", "Client", "Action", "Sub-segment", "Sector Analytics", "Report", "Roadmap", "Transcript", "Evidence", "Gap / Improvement Area", "CPG Framework", "Architecture Profile", "Architecture Element", "Reference Capability", "Architecture Gap", "Architecture Mapping", "Commercial Record"];

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const escaped = terms.filter(Boolean).map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return <>{text}</>;
  const splitRegex = new RegExp(`(${escaped.join("|")})`, "ig");
  const exactRegex = new RegExp(`^(?:${escaped.join("|")})$`, "i");
  return <>{text.split(splitRegex).map((part, index) => exactRegex.test(part) ? <mark key={index} className="rounded bg-emerald-100 px-0.5 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-100">{part}</mark> : part)}</>;
}

export default function SearchResultsPanel({ open, onClose, initialQuery = "" }: { open: boolean; onClose: () => void; initialQuery?: string }) {
  const [query, setQuery] = React.useState(initialQuery);
  const [sector, setSector] = React.useState("");
  const [type, setType] = React.useState("");
  const [client, setClient] = React.useState("");
  const [subSegment, setSubSegment] = React.useState("");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const index = React.useMemo(() => buildSearchIndex(), [open]);
  const clients = React.useMemo(() => [...new Set(index.map((item) => item.client).filter(Boolean))].sort() as string[], [index]);
  const subSegments = React.useMemo(() => [...new Set(index.map((item) => item.subSegment).filter(Boolean))].sort() as string[], [index]);
  const results = React.useMemo(() => query.trim() ? searchContextually(query, { sector, type, client, subSegment }, index).slice(0, 80) : [], [query, sector, type, client, subSegment, index]);
  const themes = React.useMemo(() => detectRepeatedThemes(index).slice(0, 8), [index]);

  React.useEffect(() => { if (open) setQuery(initialQuery); }, [open, initialQuery]);

  const openResult = (result: SearchResult) => { onClose(); navigate(result.route); };

  return (
    <AnimatePresence>
      {open ? <motion.div className="fixed inset-0 z-[90] bg-foreground/35 p-3 backdrop-blur-sm sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
        <motion.div role="dialog" aria-modal="true" aria-label="Search Smart Audit Navigator" initial={{ opacity: 0, y: 18, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.985 }} className="mx-auto flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl" onMouseDown={(event: React.MouseEvent<HTMLDivElement>) => event.stopPropagation()}>
          <div className="flex items-center gap-3 border-b bg-gradient-to-r from-emerald-50/70 via-card to-blue-50/55 p-3 dark:from-emerald-950/20 dark:via-card dark:to-blue-950/20 sm:p-4"><Search className="h-5 w-5 text-primary" /><Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search question codes, architecture, AED offers, evidence, transcripts, gaps, and reports…" className="h-11 border-0 bg-transparent text-base shadow-none focus-visible:ring-0" /><Button size="icon" variant={filtersOpen ? "soft" : "ghost"} onClick={() => setFiltersOpen(!filtersOpen)} aria-label="Toggle search filters"><Filter className="h-4 w-4" /></Button><Button size="icon" variant="ghost" onClick={onClose} aria-label="Close search"><X className="h-4 w-4" /></Button></div>
          {filtersOpen ? <div className="grid gap-2 border-b bg-muted/25 p-3 sm:grid-cols-2 lg:grid-cols-4"><Select value={sector} onChange={(event) => setSector(event.target.value)}><option value="">All sectors</option>{sectors.map((item) => <option key={item} value={item}>{item}</option>)}</Select><Select value={subSegment} onChange={(event) => setSubSegment(event.target.value)}><option value="">All sector focuses</option>{subSegments.map((item) => <option key={item}>{item}</option>)}</Select><Select value={type} onChange={(event) => setType(event.target.value)}><option value="">All source types</option>{resultTypes.map((item) => <option key={item}>{item}</option>)}</Select><Select value={client} onChange={(event) => setClient(event.target.value)}><option value="">All customers</option>{clients.map((item) => <option key={item}>{item}</option>)}</Select></div> : null}
          <div className="compact-scrollbar flex-1 overflow-y-auto p-3 sm:p-4">
            {query.trim() ? <div className="space-y-2"><div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold">{results.length} contextual result{results.length === 1 ? "" : "s"}</p><p className="text-[0.72rem] text-muted-foreground">Indexed locally with action context, synonyms, and weighted matching</p></div>{results.map((result) => <button key={result.id} type="button" onClick={() => openResult(result)} className={`group w-full rounded-xl border border-l-2 bg-card p-4 text-left transition hover:bg-accent/25 hover:shadow-card ${result.type === "Action" ? "border-l-amber-500 hover:border-amber-400" : result.type === "Transcript" ? "border-l-violet-500 hover:border-violet-400" : result.type === "Sub-segment" ? "border-l-blue-500 hover:border-blue-400" : "border-l-emerald-500 hover:border-primary/35"}`}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge variant={result.type === "Action" ? "warning" : result.type === "Transcript" ? "info" : "secondary"}>{result.type}</Badge>{result.sector ? <Badge variant="outline">{result.sector}</Badge> : null}{result.subSegment ? <Badge variant="info">{result.subSegment}</Badge> : null}{result.questionCode ? <Badge variant="outline">Question {result.questionCode}</Badge> : null}{result.source ? <Badge variant="outline">{result.source}</Badge> : null}{(result.matchLabels ?? []).map((label) => <Badge key={label} variant="warning">Matches: {label}</Badge>)}</div><h3 className="mt-2 truncate text-sm font-semibold"><Highlight text={result.title} terms={result.matchedTerms} /></h3><p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground"><Highlight text={result.snippet} terms={result.matchedTerms} /></p></div><ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-primary" /></div><div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] text-muted-foreground">{result.date ? <span>{formatDate(result.date)}</span> : null}{result.client ? <span>{result.client}</span> : null}{result.site ? <span>{result.site}</span> : null}{result.section ? <span>{result.section}</span> : null}{result.timestamp ? <span>{result.timestamp}</span> : null}</div></button>)}</div> : <div><div className="mb-3 flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><h2 className="text-sm font-semibold">Repeated themes across local engagement content</h2></div><div className="grid gap-3 sm:grid-cols-2">{themes.map((theme) => <button key={theme.theme} type="button" onClick={() => setQuery(theme.theme)} className="rounded-xl border border-t-2 border-t-blue-500 bg-blue-50/35 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/70 dark:bg-blue-950/15 dark:hover:border-blue-800"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold capitalize">{theme.theme}</p><p className="mt-1 text-xs text-muted-foreground">{theme.count} sources · {theme.clients.length} client{theme.clients.length === 1 ? "" : "s"}</p></div><Badge variant="secondary">Trace</Badge></div><div className="mt-3 flex flex-wrap gap-2">{theme.sectors.slice(0, 4).map((item) => <Badge key={item} variant="outline">{item}</Badge>)}</div></button>)}</div></div>}
            {query.trim() && !results.length ? <div className="py-14 text-center"><Search className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-3 font-semibold">No results found</h2><p className="mt-1 text-sm text-muted-foreground">Try an action such as “low maturity,” a sector focus, client/site, evidence phrase, transcript topic, or remove a filter.</p></div> : null}
          </div>
        </motion.div>
      </motion.div> : null}
    </AnimatePresence>
  );
}
