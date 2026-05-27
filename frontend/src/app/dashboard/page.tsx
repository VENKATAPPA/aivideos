"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchMyMovies } from "@/store/slices/movieSlice";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { MovieGrid }        from "@/components/dashboard/MovieGrid";
import { QuickActions }     from "@/components/dashboard/QuickActions";
import { RenderQueue }      from "@/components/dashboard/RenderQueue";
import { UsageStats }       from "@/components/dashboard/UsageStats";
import { Plus } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector(s => s.auth);
  const { list: movies, loading } = useAppSelector(s => s.movies);

  useEffect(() => { dispatch(fetchMyMovies()); }, [dispatch]);

  return (
    <div className="flex min-h-screen bg-cinegen-dark">
      <DashboardSidebar />

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <motion.h1
              className="font-cinematic text-2xl md:text-3xl font-bold"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              Welcome back,{" "}
              <span className="text-gradient">{user?.fullName?.split(" ")[0]}</span>
            </motion.h1>
            <p className="text-cinegen-muted text-sm mt-1">
              Your creative studio is ready.
            </p>
          </div>
          <Link href="/studio/new">
            <motion.button
              className="btn-primary flex items-center gap-2"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Plus className="w-4 h-4" />
              New Movie
            </motion.button>
          </Link>
        </div>

        {/* Usage stats */}
        <UsageStats />

        {/* Quick Actions */}
        <section className="mt-8">
          <h2 className="font-cinematic font-semibold text-lg mb-4 text-white">Quick Actions</h2>
          <QuickActions />
        </section>

        {/* Render Queue */}
        <section className="mt-8">
          <h2 className="font-cinematic font-semibold text-lg mb-4 text-white">Active Renders</h2>
          <RenderQueue />
        </section>

        {/* My Movies */}
        <section className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-cinematic font-semibold text-lg text-white">My Movies</h2>
            <span className="text-cinegen-muted text-sm">{movies.length} total</span>
          </div>
          <MovieGrid movies={movies} loading={loading} />
        </section>
      </main>
    </div>
  );
}
