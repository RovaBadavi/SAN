import * as React from "react";
import { Bot, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { detectRepeatedThemes, searchContextually } from "@/services/contextualSearchService";

const prompts = ["Summarize saved transcript themes", "Which engagements need attention?", "Find recurring data governance gaps", "Show AI readiness themes"];

function localResponse(prompt: string) {
  const lower = prompt.toLowerCase();
  if (lower.includes("theme") || lower.includes("recurring")) {
    const themes = detectRepeatedThemes().slice(0, 4);
    return themes.length ? `Repeated local themes: ${themes.map((item) => `${item.theme} (${item.count} sources)`).join(", ")}. Open global search to trace each source.` : "No repeated themes are currently detected across saved local content.";
  }
  const results = searchContextually(prompt).slice(0, 4);
  if (!results.length) return "No matching local workspace context was found. Try a client, site, category, transcript topic, or improvement theme.";
  return `I found ${results.length} relevant local sources: ${results.map((item) => `${item.title} — ${item.snippet}`).join(" | ")}`;
}

export default function ChatAssistant() {
  const [prompt, setPrompt] = React.useState("");
  const [answer, setAnswer] = React.useState("Ask about saved engagements, findings, roadmaps, or transcript themes. Responses are generated from local templates and the browser search index.");
  const ask = (value = prompt) => {
    if (!value.trim()) return;
    setPrompt(value);
    setAnswer(localResponse(value));
  };

  return (
    <Card>
      <CardHeader className="pb-3"><div className="flex items-center justify-between"><CardTitle className="flex items-center gap-2"><Bot className="h-4 w-4 text-primary" />SAN Assistant</CardTitle><Badge variant="secondary"><Sparkles className="mr-1 h-3 w-3" />Local</Badge></div></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">{prompts.map((item) => <button key={item} type="button" onClick={() => ask(item)} className="rounded-full border bg-card px-3 py-1.5 text-[0.72rem] font-medium transition hover:border-primary/35 hover:bg-accent">{item}</button>)}</div>
        <Textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask about local engagement context…" className="min-h-[76px]" />
        <Button size="sm" onClick={() => ask()}><Search className="mr-2 h-4 w-4" />Ask SAN Assistant</Button>
        <div className="rounded-lg border bg-muted/35 p-3 text-xs leading-5 text-muted-foreground">{answer}</div>
      </CardContent>
    </Card>
  );
}
