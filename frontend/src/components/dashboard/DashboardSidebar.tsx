"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { toggleSidebar } from "@/store/slices/uiSlice";
import { logout } from "@/store/slices/authSlice";
import {
  LayoutDashboard, Film, Wand2, Users, Mic, Music2,
  Play, Settings, Shield, CreditCard, LogOut, Menu, X, Clapperboard
} from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/dashboard",          icon: LayoutDashboard, label: "Dashboard"     },
  { href: "/studio",             icon: Film,            label: "My Movies"     },
  { href: "/studio/screenplay",  icon: Wand2,           label: "Screenplay AI" },
  { href: "/studio/storyboard",  icon: Clapperboard,    label: "Storyboard"    },
  { href: "/studio/characters",  icon: Users,           label: "Characters"    },
  { href: "/studio/voice",       icon: Mic,             label: "Voice Studio"  },
  { href: "/studio/music",       icon: Music2,          label: "BGM Composer"  },
  { href: "/studio/render",      icon: Play,            label: "Render Queue"  },
];

const BOTTOM_NAV = [
  { href: "/settings",  icon: Settings,    label: "Settings"   },
  { href: "/pricing",   icon: CreditCard,  label: "Upgrade"    },
];

export function DashboardSidebar() {
  const pathname  = usePathname();
  const dispatch  = useAppDispatch();
  const { sidebarOpen } = useAppSelector(s => s.ui);
  const { user }        = useAppSelector(s => s.auth);

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 bg-black/60 z-20 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => dispatch(toggleSidebar())}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        className={clsx(
          "fixed lg:relative z-30 h-screen flex flex-col",
          "bg-cinegen-card border-r border-cinegen-border",
          "transition-all duration-300 overflow-hidden",
          sidebarOpen ? "w-60" : "w-16"
        )}
        initial={false}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-cinegen-border h-16">
          <AnimatePresence>
            {sidebarOpen && (
              <motion.span
                className="font-cinematic font-black text-gradient text-lg"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
              >
                CINEGEN AI
              </motion.span>
            )}
          </AnimatePresence>
          <button
            onClick={() => dispatch(toggleSidebar())}
            className="text-cinegen-muted hover:text-white transition-colors flex-shrink-0"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto no-scrollbar">
          <ul className="space-y-1 px-2">
            {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={clsx(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group",
                      active
                        ? "bg-cinegen-primary/20 text-white border border-cinegen-primary/30"
                        : "text-cinegen-muted hover:text-white hover:bg-white/5"
                    )}
                    title={!sidebarOpen ? label : undefined}
                  >
                    <Icon className={clsx("w-5 h-5 flex-shrink-0", active && "text-cinegen-primary")} />
                    <AnimatePresence>
                      {sidebarOpen && (
                        <motion.span
                          className="text-sm font-medium whitespace-nowrap overflow-hidden"
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={{ opacity: 0, width: 0 }}
                        >
                          {label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {active && sidebarOpen && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cinegen-primary" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom */}
        <div className="border-t border-cinegen-border py-4 px-2 space-y-1">
          {BOTTOM_NAV.map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-cinegen-muted hover:text-white hover:bg-white/5 transition-all"
              title={!sidebarOpen ? label : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span className="text-sm">{label}</span>}
            </Link>
          ))}

          {/* User info */}
          {sidebarOpen && user && (
            <div className="flex items-center gap-3 px-3 py-2 mt-2">
              <div className="w-8 h-8 rounded-full bg-cinegen-primary/30 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                {user.fullName.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <div className="text-sm font-medium text-white truncate">{user.fullName}</div>
                <div className="text-xs text-cinegen-muted truncate">{user.role}</div>
              </div>
            </div>
          )}

          <button
            onClick={() => dispatch(logout())}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all w-full"
            title={!sidebarOpen ? "Logout" : undefined}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span className="text-sm">Logout</span>}
          </button>
        </div>
      </motion.aside>
    </>
  );
}
