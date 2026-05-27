"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Wand2, Users, Mic, Film, Music2, Clapperboard } from "lucide-react";

const ACTIONS = [
  { href: "/studio/new",                 icon: Film,        label: "New Movie",      color: "from-violet-600 to-purple-700" },
  { href: "/studio/screenplay",          icon: Wand2,       label: "Write Script",   color: "from-cyan-600   to-blue-700"   },
  { href: "/studio/storyboard",          icon: Clapperboard,label: "Storyboard",     color: "from-amber-500  to-orange-600" },
  { href: "/studio/characters",          icon: Users,       label: "Characters",     color: "from-pink-600   to-rose-700"   },
  { href: "/studio/voice",               icon: Mic,         label: "Voice Studio",   color: "from-green-600  to-emerald-700"},
  { href: "/studio/music",               icon: Music2,      label: "BGM Composer",   color: "from-red-600    to-rose-700"   },
];

export function QuickActions() {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
      {ACTIONS.map(({ href, icon: Icon, label, color }, i) => (
        <Link key={href} href={href}>
          <motion.div
            className="glass-card p-4 flex flex-col items-center gap-2 cursor-pointer group"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4, scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-medium text-cinegen-muted group-hover:text-white transition-colors text-center leading-tight">
              {label}
            </span>
          </motion.div>
        </Link>
      ))}
    </div>
  );
}
