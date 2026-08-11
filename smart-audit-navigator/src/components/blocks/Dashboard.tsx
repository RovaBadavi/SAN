import { AnimatePresence, motion } from "framer-motion";
import type { Role } from "@/types";
import ManagerWorkspace from "./ManagerWorkspace";
import ConsultantWorkspace from "./ConsultantWorkspace";
import AdminConfiguration from "./AdminConfiguration";
import RoleDashboardHero from "./RoleDashboardHero";
import { PageSectionLayout, type PageSectionItem } from "./PageSectionSidebar";

export default function Dashboard({ role }: { role: Role }) {
  const workspace = role === "Manager" ? <ManagerWorkspace /> : role === "Consultant" ? <ConsultantWorkspace /> : <AdminConfiguration embedded />;

  const sections: PageSectionItem[] = role === "Manager"
    ? [
        { id: "executive-attention", label: "Executive Attention" },
        { id: "operational-portfolio", label: "Operational Portfolio" },
        { id: "manager-analytics", label: "Manager Analytics" },
        { id: "sector-industry", label: "Sector vs Industry" },
        { id: "reports-handovers", label: "Reports and Handovers" },
      ]
    : role === "Consultant"
      ? [
          { id: "client-insights", label: "Client Insights" },
          { id: "key-clients", label: "Key Clients" },
          { id: "opportunities", label: "Opportunities" },
          { id: "regional-map", label: "Regional Map" },
          { id: "in-progress-engagements", label: "In-Progress Engagements" },
          { id: "reports-roadmaps", label: "Reports and Roadmaps" },
          { id: "consultant-action-center", label: "Consultant Action Center" },
          { id: "san-assistant", label: "SAN Assistant" },
        ]
      : [
          { id: "configuration-overview", label: "Configuration Overview" },
          { id: "admin-question-bank", label: "Question Bank" },
          { id: "sector-frameworks", label: "Sector Frameworks" },
          { id: "discovery-defaults", label: "Discovery Defaults" },
          { id: "appearance-display", label: "Appearance and Display" },
          { id: "admin-storage", label: "Storage and Sources" },
          { id: "admin-assistant", label: "Admin Assistant" },
        ];

  return (
    <PageSectionLayout sections={sections} title={`${role} page sections`} accent={role === "Manager" ? "manager" : role === "Consultant" ? "consultant" : "admin"}>
    <div className="page-shell !px-0">
      <AnimatePresence mode="wait">
        <motion.div key={`hero-${role}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.2 }}>
          <RoleDashboardHero role={role} />
        </motion.div>
      </AnimatePresence>
      <AnimatePresence mode="wait">
        <motion.div key={role} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          {workspace}
        </motion.div>
      </AnimatePresence>
    </div>
    </PageSectionLayout>
  );
}
