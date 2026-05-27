"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Film, Clock, Globe2, Play, MoreVertical } from "lucide-react";
import { clsx } from "clsx";

const STATUS_COLORS: Record<string, string> = {
  draft:           "text-cinegen-muted  border-cinegen-border",
  generating:      "text-yellow-400     border-yellow-500/40",
  rendering:       "text-cyan-400       border-cyan-500/40",
  completed:       "text-green-400      border-green-500/40",
  published:       "text-violet-400     border-violet-500/40",
  failed:          "text-red-400        border-red-500/40",
};

function MovieCard({ movie }: { movie: any }) {
  const statusColor = STATUS_COLORS[movie.status] ?? STATUS_COLORS.draft;

  return (
    <motion.div
      className="glass-card overflow-hidden group"
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.2 }}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-cinegen-border overflow-hidden">
        {movie.thumbnailUrl ? (
          <img src={movie.thumbnailUrl} alt={movie.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cinegen-primary/20 to-cinegen-secondary/20">
            <Film className="w-12 h-12 text-cinegen-primary/40" />
          </div>
        )}

        {/* Play overlay */}
        {movie.previewUrl && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/50">
            <Link href={`/studio/${movie.id}`}>
              <div className="w-14 h-14 rounded-full bg-cinegen-primary flex items-center justify-center shadow-glow-violet">
                <Play className="w-6 h-6 text-white ml-1" />
              </div>
            </Link>
          </div>
        )}

        {/* Status badge */}
        <div className={clsx(
          "absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-medium border capitalize",
          statusColor
        )}>
          {movie.status}
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <Link href={`/studio/${movie.id}`}>
          <h3 className="font-semibold text-white truncate hover:text-cinegen-primary transition-colors">
            {movie.title}
          </h3>
        </Link>
        <div className="flex items-center gap-3 mt-2 text-xs text-cinegen-muted">
          {movie.genre && (
            <span className="px-2 py-0.5 rounded-md bg-cinegen-primary/10 text-cinegen-primary capitalize">
              {movie.genre}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Globe2 className="w-3 h-3" />
            {movie.language?.toUpperCase()}
          </span>
          {movie.durationSeconds && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {Math.floor(movie.durationSeconds / 60)}m {movie.durationSeconds % 60}s
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function SkeletonCard() {
  return (
    <div className="glass-card overflow-hidden animate-pulse">
      <div className="aspect-video bg-cinegen-border/50" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-cinegen-border/50 rounded w-3/4" />
        <div className="h-3 bg-cinegen-border/50 rounded w-1/2" />
      </div>
    </div>
  );
}

export function MovieGrid({ movies, loading }: { movies: any[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  if (!movies.length) {
    return (
      <div className="glass-card p-16 text-center">
        <Film className="w-16 h-16 text-cinegen-muted mx-auto mb-4 opacity-40" />
        <h3 className="font-cinematic text-xl font-bold text-white mb-2">No movies yet</h3>
        <p className="text-cinegen-muted text-sm">Create your first AI cinematic movie</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {movies.map((movie, i) => (
        <motion.div key={movie.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}>
          <MovieCard movie={movie} />
        </motion.div>
      ))}
    </div>
  );
}
