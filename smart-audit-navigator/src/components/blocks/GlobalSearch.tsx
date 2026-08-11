import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Command, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { buildSearchIndex } from "@/services/searchIndexService";
import { searchContextually } from "@/services/contextualSearchService";
import { navigate } from "@/lib/navigation";
import SearchResultsPanel from "./SearchResultsPanel";

export default function GlobalSearch() {
  const [query, setQuery] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const results = React.useMemo(() => query.trim() ? searchContextually(query, {}, buildSearchIndex()).slice(0, 6) : [], [query]);

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setExpanded(true);
      }
      if (event.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="relative w-full max-w-[290px]">
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => setFocused(false), 150)} onKeyDown={(event) => { if (event.key === "Enter" && query.trim()) setExpanded(true); }} placeholder="Search workspace…" className="h-9 bg-muted/45 pl-9 pr-12 text-xs" /><span className="pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded border bg-card px-1.5 py-0.5 text-[0.62rem] text-muted-foreground"><Command className="h-2.5 w-2.5" />K</span></div>
      <AnimatePresence>{focused && query.trim() ? <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} className="absolute right-0 top-11 z-50 w-[min(430px,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-card shadow-2xl"><div className="p-2">{results.length ? results.map((result) => <button key={result.id} type="button" onMouseDown={(event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault()} onClick={() => { setFocused(false); setQuery(""); navigate(result.route); }} className="flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition hover:bg-accent"><Badge variant="secondary" className="mt-0.5 shrink-0">{result.type}</Badge><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{result.title}</p><p className="mt-0.5 line-clamp-1 text-[0.7rem] text-muted-foreground">{result.snippet}</p></div><ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground" /></button>) : <p className="p-4 text-center text-xs text-muted-foreground">No matching local sources.</p>}</div><button type="button" onMouseDown={(event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault()} onClick={() => { setFocused(false); setExpanded(true); }} className="w-full border-t bg-muted/25 px-3 py-2.5 text-center text-xs font-semibold text-primary transition hover:bg-accent">Open expanded contextual search</button></motion.div> : null}</AnimatePresence>
      <SearchResultsPanel open={expanded} onClose={() => setExpanded(false)} initialQuery={query} />
    </div>
  );
}
