"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { HeroCanvas } from "@/components/ui/HeroCanvas";
import { FeatureCard } from "@/components/ui/FeatureCard";
import { StepFlow } from "@/components/ui/StepFlow";
import {
  Film, Wand2, Mic, Music, Clapperboard, Globe2,
  Play, ArrowRight, Sparkles, Shield, Zap
} from "lucide-react";

const FEATURES = [
  { icon: Wand2,       title: "AI Screenplay",   desc: "Generate full screenplays from a single prompt in 5 languages",   color: "violet" },
  { icon: Film,        title: "Scene Generator", desc: "Cinematic AI scenes with lighting, weather & camera control",       color: "cyan"   },
  { icon: Clapperboard,title: "Storyboard AI",   desc: "Auto-generate professional storyboards from your screenplay",       color: "amber"  },
  { icon: Mic,         title: "Voice Studio",    desc: "Multi-language AI voices, dubbing & lip-sync technology",           color: "violet" },
  { icon: Music,       title: "BGM Composer",    desc: "Original background scores generated for every genre & mood",       color: "cyan"   },
  { icon: Globe2,      title: "Multi-Language",  desc: "Kannada, English, Hindi, Tamil & Telugu fully supported",          color: "amber"  },
];

const STATS = [
  { value: "50K+", label: "Movies Created" },
  { value: "5",    label: "Languages"      },
  { value: "99.9%", label: "Uptime"        },
  { value: "4K",   label: "Export Quality" },
];

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-cinegen-dark">
      {/* Animated scan line */}
      <div className="scan-overlay" />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center">
        <HeroCanvas />

        <div className="relative z-10 text-center px-4 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-cinegen-border bg-cinegen-card mb-6">
              <Sparkles className="w-4 h-4 text-cinegen-primary" />
              <span className="text-sm text-cinegen-muted">AI-Powered Movie Creation Platform</span>
            </div>

            <h1 className="font-cinematic text-5xl md:text-7xl lg:text-8xl font-black mb-6 leading-tight">
              <span className="text-gradient">CINEGEN</span>
              <br />
              <span className="text-white">AI</span>
            </h1>

            <p className="text-xl md:text-2xl text-cinegen-muted max-w-3xl mx-auto mb-4 leading-relaxed">
              Transform your story into a{" "}
              <span className="text-white font-semibold">cinematic masterpiece</span>.
              <br />
              AI Screenplay → Storyboard → Characters → Voices → Full Movie.
            </p>

            <p className="text-sm text-cinegen-muted mb-10">
              Supports · Kannada · English · Hindi · Tamil · Telugu
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register">
                <motion.button
                  className="btn-primary flex items-center gap-2 text-lg px-8 py-4"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Play className="w-5 h-5" />
                  Start Creating Free
                </motion.button>
              </Link>
              <Link href="/explore">
                <motion.button
                  className="btn-secondary flex items-center gap-2 text-lg px-8 py-4"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Explore Gallery
                  <ArrowRight className="w-5 h-5" />
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <div className="w-6 h-10 rounded-full border-2 border-cinegen-border flex justify-center pt-2">
            <div className="w-1 h-2 rounded-full bg-cinegen-primary" />
          </div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="py-16 border-y border-cinegen-border">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
            >
              <div className="text-4xl font-cinematic font-black text-gradient mb-1">{stat.value}</div>
              <div className="text-cinegen-muted text-sm">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-4 max-w-7xl mx-auto">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="font-cinematic text-3xl md:text-5xl font-bold mb-4">
            <span className="text-gradient">Everything You Need</span>
          </h2>
          <p className="text-cinegen-muted text-lg max-w-2xl mx-auto">
            A complete AI movie studio in your browser. No experience required.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} {...f} delay={i * 0.1} />
          ))}
        </div>
      </section>

      {/* AI Workflow */}
      <section className="py-24 px-4 bg-gradient-to-b from-transparent via-cinegen-card/20 to-transparent">
        <div className="max-w-5xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="font-cinematic text-3xl md:text-5xl font-bold mb-4">
              <span className="text-gradient">AI Workflow</span>
            </h2>
            <p className="text-cinegen-muted">From idea to final movie in minutes</p>
          </motion.div>
          <StepFlow />
        </div>
      </section>

      {/* Trust & Ethics */}
      <section className="py-24 px-4 max-w-5xl mx-auto">
        <div className="glass-card p-8 md:p-12">
          <div className="flex items-start gap-4 mb-6">
            <Shield className="w-8 h-8 text-cinegen-secondary flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-cinematic text-2xl font-bold text-white mb-2">
                Ethical AI & Legal Compliance
              </h3>
              <p className="text-cinegen-muted leading-relaxed">
                CineGen AI is built with responsible AI at its core. We enforce consent-based voice cloning,
                prohibit unauthorized deepfakes, moderate all generated content, apply copyright safety checks,
                and watermark all outputs. Real-person likenesses require verified consent documentation.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              "No Unauthorized Deepfakes",
              "Consent-Based Voice Cloning",
              "AI Content Moderation",
              "Copyright Safety Checks"
            ].map(item => (
              <div key={item} className="flex items-center gap-2 text-sm text-cinegen-muted">
                <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
        >
          <Zap className="w-12 h-12 text-cinegen-accent mx-auto mb-6" />
          <h2 className="font-cinematic text-4xl md:text-6xl font-black mb-6">
            Ready to Create?
          </h2>
          <p className="text-cinegen-muted text-lg mb-10 max-w-xl mx-auto">
            Join 50,000+ creators making cinematic content with AI.
            Free plan includes 3 movies per month.
          </p>
          <Link href="/auth/register">
            <button className="btn-primary text-xl px-12 py-5">
              Start for Free — No Credit Card Required
            </button>
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-cinegen-border py-12 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="font-cinematic font-bold text-xl text-gradient">CINEGEN AI</div>
          <div className="flex gap-8 text-sm text-cinegen-muted">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms"   className="hover:text-white transition-colors">Terms</Link>
            <Link href="/docs"    className="hover:text-white transition-colors">API Docs</Link>
            <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
          </div>
          <div className="text-sm text-cinegen-muted">
            © 2025 CineGen AI. Responsible AI filmmaking.
          </div>
        </div>
      </footer>
    </main>
  );
}
