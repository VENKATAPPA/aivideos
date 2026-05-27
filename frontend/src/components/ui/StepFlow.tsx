"use client";

import { motion } from "framer-motion";
import { Wand2, Image, Users, Mic, Film, Download, ArrowRight } from "lucide-react";

const STEPS = [
  { icon: Wand2,    label: "Write Prompt",     desc: "Describe your movie idea"       },
  { icon: Wand2,    label: "AI Screenplay",    desc: "Full script generated in seconds" },
  { icon: Image,    label: "Storyboard",       desc: "Visual scene-by-scene breakdown" },
  { icon: Users,    label: "Characters",       desc: "AI actors & avatars created"     },
  { icon: Mic,      label: "Voices & Audio",   desc: "Multi-language AI dubbing"       },
  { icon: Film,     label: "Scene Render",     desc: "Cinematic video generation"      },
  { icon: Download, label: "Export Movie",     desc: "4K MP4, Reels, YouTube Shorts"   },
];

export function StepFlow() {
  return (
    <div className="flex flex-col md:flex-row items-center gap-2 flex-wrap justify-center">
      {STEPS.map((step, i) => (
        <div key={step.label} className="flex items-center gap-2">
          <motion.div
            className="glass-card p-4 text-center w-32 flex flex-col items-center gap-2"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
            viewport={{ once: true }}
            whileHover={{ scale: 1.05 }}
          >
            <div className="w-10 h-10 rounded-full bg-cinegen-primary/20 flex items-center justify-center">
              <step.icon className="w-5 h-5 text-cinegen-primary" />
            </div>
            <span className="text-xs font-semibold text-white leading-tight">{step.label}</span>
            <span className="text-xs text-cinegen-muted leading-tight hidden md:block">{step.desc}</span>
          </motion.div>
          {i < STEPS.length - 1 && (
            <ArrowRight className="w-4 h-4 text-cinegen-border flex-shrink-0 hidden md:block" />
          )}
        </div>
      ))}
    </div>
  );
}
