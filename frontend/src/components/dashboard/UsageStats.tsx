"use client";

import { motion } from "framer-motion";
import { Film, Clock, HardDrive, Zap } from "lucide-react";

const STATS = [
  { icon: Film,      label: "Movies This Month", value: 3,    max: 20,  unit: ""   , color: "violet" },
  { icon: Clock,     label: "Render Minutes",     value: 47,   max: 300, unit: "min", color: "cyan"   },
  { icon: HardDrive, label: "Storage Used",       value: 2.3,  max: 50,  unit: "GB" , color: "amber"  },
  { icon: Zap,       label: "AI Credits",         value: 180,  max: 500, unit: ""   , color: "violet" },
];

const COLOR = {
  violet: "from-violet-600 to-purple-600",
  cyan:   "from-cyan-500   to-blue-600",
  amber:  "from-amber-500  to-orange-500",
};

export function UsageStats() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {STATS.map((s, i) => {
        const pct  = Math.min(100, (s.value / s.max) * 100);
        const grad = COLOR[s.color as keyof typeof COLOR];
        return (
          <motion.div
            key={s.label}
            className="glass-card p-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <s.icon className="w-4 h-4 text-cinegen-muted" />
              <span className="text-xs text-cinegen-muted">{s.label}</span>
            </div>
            <div className="text-2xl font-cinematic font-bold text-white mb-2">
              {s.value}
              <span className="text-sm font-normal text-cinegen-muted ml-1">{s.unit}</span>
              <span className="text-xs text-cinegen-muted">/{s.max}</span>
            </div>
            <div className="progress-bar">
              <motion.div
                className={`progress-fill bg-gradient-to-r ${grad}`}
                style={{ width: `${pct}%` }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, delay: i * 0.1 }}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
