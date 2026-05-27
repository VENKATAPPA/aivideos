"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

const COLOR_MAP = {
  violet: { icon: "text-violet-400",  glow: "shadow-glow-violet", border: "hover:border-violet-500/50" },
  cyan:   { icon: "text-cyan-400",    glow: "shadow-glow-cyan",   border: "hover:border-cyan-500/50"   },
  amber:  { icon: "text-amber-400",   glow: "shadow-glow-amber",  border: "hover:border-amber-500/50"  },
};

interface FeatureCardProps {
  icon:  LucideIcon;
  title: string;
  desc:  string;
  color: keyof typeof COLOR_MAP;
  delay?: number;
}

export function FeatureCard({ icon: Icon, title, desc, color, delay = 0 }: FeatureCardProps) {
  const colors = COLOR_MAP[color];
  return (
    <motion.div
      className={`glass-card p-6 transition-all duration-300 ${colors.border} group`}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      viewport={{ once: true }}
      whileHover={{ y: -4 }}
    >
      <div className={`inline-flex p-3 rounded-xl mb-4 ${colors.icon} bg-current/10`}>
        <Icon className={`w-6 h-6 ${colors.icon}`} />
      </div>
      <h3 className="font-cinematic font-bold text-lg text-white mb-2 group-hover:text-gradient transition-all">
        {title}
      </h3>
      <p className="text-cinegen-muted text-sm leading-relaxed">{desc}</p>
    </motion.div>
  );
}
