"use client";

import { useAppSelector } from "@/hooks/redux";
import { motion } from "framer-motion";
import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";

const STATUS_ICON = {
  queued:    <Clock     className="w-4 h-4 text-cinegen-muted" />,
  running:   <Loader2   className="w-4 h-4 text-cyan-400 animate-spin" />,
  completed: <CheckCircle2 className="w-4 h-4 text-green-400" />,
  failed:    <XCircle   className="w-4 h-4 text-red-400" />,
};

export function RenderQueue() {
  const { jobs } = useAppSelector(s => s.render);
  const entries = Object.values(jobs);

  if (!entries.length) {
    return (
      <div className="glass-card p-6 text-center text-cinegen-muted text-sm">
        No active render jobs. Start rendering a movie to see progress here.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map(job => (
        <motion.div
          key={job.jobId}
          className="glass-card p-4"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {STATUS_ICON[job.status]}
              <span className="text-sm font-medium text-white">{job.step}</span>
            </div>
            <span className="text-xs text-cinegen-muted capitalize">{job.status}</span>
          </div>

          {(job.status === "running" || job.status === "queued") && (
            <div>
              <div className="progress-bar">
                <motion.div
                  className="progress-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${job.progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <div className="flex justify-between mt-1 text-xs text-cinegen-muted">
                <span>{job.progress}%</span>
                <span className="font-mono text-xs opacity-50">{job.jobId.slice(0, 8)}…</span>
              </div>
            </div>
          )}

          {job.status === "completed" && job.outputUrl && (
            <a href={job.outputUrl} target="_blank" rel="noopener noreferrer"
              className="text-xs text-cinegen-secondary hover:underline mt-1 block">
              Download output →
            </a>
          )}

          {job.status === "failed" && job.error && (
            <p className="text-xs text-red-400 mt-1">{job.error}</p>
          )}
        </motion.div>
      ))}
    </div>
  );
}
