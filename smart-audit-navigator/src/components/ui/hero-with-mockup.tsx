import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Glow } from "./glow";

export function HeroWithMockup({ copy, actions, mockup }: { copy: ReactNode; actions: ReactNode; mockup: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-5 shadow-soft dark:border-emerald-900/50 dark:from-emerald-950/45 dark:via-card dark:to-teal-950/30 sm:p-7">
      <Glow />
      <div className="relative grid items-center gap-7 lg:grid-cols-[0.9fr_1.35fr]">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          {copy}
          <div className="mt-5 flex flex-wrap gap-3">{actions}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.05 }}>
          {mockup}
        </motion.div>
      </div>
    </section>
  );
}
