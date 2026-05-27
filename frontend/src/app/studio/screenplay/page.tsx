"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { generateScreenplay } from "@/store/slices/movieSlice";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { Wand2, Loader2, Globe2, Sliders, Copy, Download, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

const GENRES   = ["action","drama","comedy","horror","sci-fi","romance","thriller","documentary","animation"];
const TONES    = ["dark","light","intense","humorous","emotional","mysterious","epic","romantic"];
const LANGUAGES = [
  { code: "en", name: "English"  },
  { code: "hi", name: "Hindi"    },
  { code: "kn", name: "Kannada"  },
  { code: "ta", name: "Tamil"    },
  { code: "te", name: "Telugu"   },
];

export default function ScreenplayPage() {
  const dispatch = useAppDispatch();
  const { currentMovie } = useAppSelector(s => s.movies);
  const [generating, setGenerating] = useState(false);
  const [screenplay,  setScreenplay]  = useState<string | null>(null);
  const { register, handleSubmit, watch } = useForm({
    defaultValues: {
      prompt:    "",
      language:  "en",
      genre:     "drama",
      tone:      "emotional",
      duration:  10,
    }
  });

  const onSubmit = async (data: any) => {
    if (!currentMovie) {
      toast.error("Select or create a movie first");
      return;
    }
    setGenerating(true);
    try {
      const result = await dispatch(generateScreenplay({
        id: currentMovie.id,
        dto: { prompt: data.prompt, language: data.language, genre: data.genre, toneStyle: data.tone, targetDurationMinutes: data.duration }
      }));
      if (generateScreenplay.fulfilled.match(result)) {
        setScreenplay(result.payload.data.generatedText);
        toast.success("Screenplay generated!");
      }
    } finally {
      setGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (screenplay) {
      navigator.clipboard.writeText(screenplay);
      toast.success("Copied to clipboard");
    }
  };

  return (
    <div className="flex min-h-screen bg-cinegen-dark">
      <DashboardSidebar />

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-cinegen-primary/20 flex items-center justify-center">
                <Wand2 className="w-5 h-5 text-cinegen-primary" />
              </div>
              <div>
                <h1 className="font-cinematic font-bold text-2xl text-white">AI Screenplay Writer</h1>
                <p className="text-cinegen-muted text-sm">Generate professional screenplays with AI</p>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Panel */}
            <div className="glass-card p-6">
              <h2 className="font-semibold text-white mb-5 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cinegen-primary" />
                Story Parameters
              </h2>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="block text-sm text-cinegen-muted mb-1.5">Story Prompt *</label>
                  <textarea
                    {...register("prompt", { required: true })}
                    rows={5}
                    placeholder="Describe your movie story idea... e.g., 'A village farmer discovers an ancient AI device that predicts the future, but using it comes with a terrible cost...'"
                    className="w-full px-4 py-3 rounded-xl bg-cinegen-dark border border-cinegen-border text-white placeholder:text-cinegen-muted/40 focus:outline-none focus:border-cinegen-primary transition-colors resize-none text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-cinegen-muted mb-1.5 flex items-center gap-1">
                      <Globe2 className="w-3.5 h-3.5" /> Language
                    </label>
                    <select {...register("language")}
                      className="w-full px-3 py-2.5 rounded-xl bg-cinegen-dark border border-cinegen-border text-white text-sm focus:outline-none focus:border-cinegen-primary">
                      {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-cinegen-muted mb-1.5">Genre</label>
                    <select {...register("genre")}
                      className="w-full px-3 py-2.5 rounded-xl bg-cinegen-dark border border-cinegen-border text-white text-sm focus:outline-none focus:border-cinegen-primary">
                      {GENRES.map(g => <option key={g} value={g} className="capitalize">{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-cinegen-muted mb-1.5">Emotional Tone</label>
                    <select {...register("tone")}
                      className="w-full px-3 py-2.5 rounded-xl bg-cinegen-dark border border-cinegen-border text-white text-sm focus:outline-none focus:border-cinegen-primary">
                      {TONES.map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-cinegen-muted mb-1.5">Duration (min)</label>
                    <input type="number" {...register("duration")} min={1} max={180}
                      className="w-full px-3 py-2.5 rounded-xl bg-cinegen-dark border border-cinegen-border text-white text-sm focus:outline-none focus:border-cinegen-primary" />
                  </div>
                </div>

                <button type="submit" disabled={generating}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 mt-2">
                  {generating
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating Screenplay…</>
                    : <><Wand2 className="w-4 h-4" /> Generate Screenplay</>
                  }
                </button>
              </form>
            </div>

            {/* Output Panel */}
            <div className="glass-card p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-white">Generated Screenplay</h2>
                {screenplay && (
                  <div className="flex gap-2">
                    <button onClick={copyToClipboard}
                      className="btn-secondary px-3 py-1.5 text-xs flex items-center gap-1">
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                    <button onClick={handleSubmit(onSubmit)}
                      className="btn-secondary px-3 py-1.5 text-xs flex items-center gap-1">
                      <RefreshCw className="w-3.5 h-3.5" /> Regenerate
                    </button>
                  </div>
                )}
              </div>

              <AnimatePresence mode="wait">
                {generating && (
                  <motion.div key="loading"
                    className="flex-1 flex flex-col items-center justify-center gap-4 min-h-64"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full border-2 border-cinegen-primary/30 animate-spin border-t-cinegen-primary" />
                      <Wand2 className="w-6 h-6 text-cinegen-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                    </div>
                    <p className="text-cinegen-muted text-sm animate-pulse">AI is crafting your screenplay…</p>
                  </motion.div>
                )}

                {!generating && screenplay && (
                  <motion.div key="screenplay"
                    className="flex-1 overflow-y-auto"
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed bg-cinegen-dark rounded-xl p-4 max-h-[60vh] overflow-y-auto border border-cinegen-border">
                      {screenplay}
                    </pre>
                  </motion.div>
                )}

                {!generating && !screenplay && (
                  <motion.div key="empty"
                    className="flex-1 flex items-center justify-center min-h-64 text-cinegen-muted text-sm text-center"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div>
                      <Wand2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p>Your screenplay will appear here</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
