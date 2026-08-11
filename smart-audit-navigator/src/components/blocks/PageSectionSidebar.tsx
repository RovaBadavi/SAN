import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ListTree, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PageSectionItem = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
};

export type PageSectionSidebarProps = {
  title?: string;
  sections: PageSectionItem[];
  activeSectionId?: string;
  defaultOpen?: boolean;
  accent?: "manager" | "consultant" | "admin" | "assessment" | "discovery" | "analytics";
  onActiveSectionChange?: (id: string) => void;
};

const STORAGE_KEY = "sanPageSidebarCollapsed";

const accentClasses = {
  manager: "data-[active=true]:border-emerald-500 data-[active=true]:bg-emerald-50 data-[active=true]:text-emerald-800 dark:data-[active=true]:bg-emerald-950/35 dark:data-[active=true]:text-emerald-200",
  consultant: "data-[active=true]:border-blue-500 data-[active=true]:bg-blue-50 data-[active=true]:text-blue-800 dark:data-[active=true]:bg-blue-950/35 dark:data-[active=true]:text-blue-200",
  admin: "data-[active=true]:border-violet-500 data-[active=true]:bg-violet-50 data-[active=true]:text-violet-800 dark:data-[active=true]:bg-violet-950/35 dark:data-[active=true]:text-violet-200",
  assessment: "data-[active=true]:border-emerald-500 data-[active=true]:bg-emerald-50 data-[active=true]:text-emerald-800 dark:data-[active=true]:bg-emerald-950/35 dark:data-[active=true]:text-emerald-200",
  discovery: "data-[active=true]:border-amber-500 data-[active=true]:bg-amber-50 data-[active=true]:text-amber-800 dark:data-[active=true]:bg-amber-950/35 dark:data-[active=true]:text-amber-200",
  analytics: "data-[active=true]:border-cyan-500 data-[active=true]:bg-cyan-50 data-[active=true]:text-cyan-800 dark:data-[active=true]:bg-cyan-950/35 dark:data-[active=true]:text-cyan-200",
};

function readCollapsed(defaultOpen: boolean) {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === null ? !defaultOpen : stored === "true";
  } catch {
    return !defaultOpen;
  }
}

export function usePageSectionTracking(sections: PageSectionItem[], controlled?: string, onChange?: (id: string) => void) {
  const [active, setActive] = React.useState(controlled || sections[0]?.id || "");

  React.useEffect(() => {
    if (controlled) setActive(controlled);
  }, [controlled]);

  React.useEffect(() => {
    const elements = sections.map((item) => document.getElementById(item.id)).filter(Boolean) as HTMLElement[];
    if (!elements.length || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActive(visible.target.id);
          onChange?.(visible.target.id);
        }
      },
      { rootMargin: "-18% 0px -62% 0px", threshold: [0.05, 0.2, 0.5] },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [sections, onChange]);

  return [active, setActive] as const;
}

export default function PageSectionSidebar({ title = "Page sections", sections, activeSectionId, defaultOpen = true, accent = "assessment", onActiveSectionChange }: PageSectionSidebarProps) {
  const [collapsed, setCollapsed] = React.useState(() => readCollapsed(defaultOpen));
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [active, setActive] = usePageSectionTracking(sections, activeSectionId, onActiveSectionChange);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { window.localStorage.setItem(STORAGE_KEY, String(next)); } catch { /* local preference only */ }
  };

  const goTo = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    setActive(id);
    setMobileOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set("section", id);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash.split("?")[0]}`);
  };

  const items = (mobile = false) => (
    <nav className="space-y-1" aria-label="Page section navigation">
      {sections.map((section, index) => {
        const isActive = active === section.id;
        return (
          <button
            key={section.id}
            type="button"
            data-active={isActive}
            onClick={() => goTo(section.id)}
            title={collapsed && !mobile ? section.label : undefined}
            className={cn(
              "group flex w-full items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive && "font-semibold",
              accentClasses[accent],
              collapsed && !mobile && "justify-center px-2",
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-background/75 text-current shadow-sm">{section.icon || <span className="text-[0.68rem] font-bold">{index + 1}</span>}</span>
            {(!collapsed || mobile) && <span className="min-w-0 flex-1 truncate">{section.label}</span>}
            {(!collapsed || mobile) && section.badge !== undefined && <span className="rounded-full bg-background px-1.5 py-0.5 text-[0.65rem] font-semibold">{section.badge}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      <div className="no-print mb-3 flex lg:hidden">
        <Button variant="outline" size="sm" onClick={() => setMobileOpen(true)}><Menu className="mr-2 h-4 w-4" />Page sections</Button>
      </div>

      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 56 : 232 }}
        transition={{ duration: 0.2 }}
        className="no-print sticky top-[82px] hidden h-[calc(100vh-98px)] shrink-0 self-start overflow-hidden rounded-xl border bg-card/92 shadow-card backdrop-blur lg:block"
      >
        <div className="flex items-center justify-between border-b px-2.5 py-2.5">
          {!collapsed && <div className="flex min-w-0 items-center gap-2"><ListTree className="h-4 w-4 shrink-0 text-primary" /><span className="truncate text-xs font-semibold">{title}</span></div>}
          <Button size="icon" variant="ghost" className={cn("h-8 w-8", collapsed && "mx-auto")} onClick={toggle} aria-label={collapsed ? "Expand page navigation" : "Collapse page navigation"}>{collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}</Button>
        </div>
        <div className="h-[calc(100%-53px)] overflow-y-auto p-2">{items()}</div>
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="no-print fixed inset-0 z-[70] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-black/45" aria-label="Close page sections" onClick={() => setMobileOpen(false)} />
            <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.2 }} className="absolute inset-y-0 left-0 w-[86vw] max-w-[320px] overflow-y-auto border-r bg-card p-4 shadow-xl">
              <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Page navigation</p><h2 className="mt-1 text-base font-semibold">{title}</h2></div><Button size="icon" variant="ghost" onClick={() => setMobileOpen(false)} aria-label="Close page navigation"><X className="h-5 w-5" /></Button></div>
              {items(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function PageSectionLayout({ sections, title, accent = "assessment", children }: { sections: PageSectionItem[]; title?: string; accent?: PageSectionSidebarProps["accent"]; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1600px] items-start gap-4 px-4 sm:px-6 lg:px-8">
      <PageSectionSidebar title={title} sections={sections} accent={accent} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
