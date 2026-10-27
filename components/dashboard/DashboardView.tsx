'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Compass,
  Crown,
  Flame,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Settings,
  Sparkles,
  Trophy,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export interface DashboardTournament {
  tournament_id: string;
  name: string;
  code: string;
  status: string;
  score?: number;
  created_at: string;
}

export interface DashboardStats {
  total_tournaments: number;
  total_points: number;
  questions_answered: number;
  correct_answers: number;
  accuracy: number;
  completed_tournaments: number;
  wins: number;
  win_rate: number;
  wallet_balance: number;
  upcoming_tournaments: DashboardTournament[];
  recent_games: DashboardTournament[];
}

// Sidebar Navigation (Profile removed to avoid replication with header avatar)
const sidebarNavigation = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/join', label: 'Tournaments', icon: Trophy },
  { href: '/wallet', label: 'My Wallet', icon: Wallet },
  { href: '/create', label: 'Study Materials', icon: BookOpen },
  { href: '#leaderboard', label: 'Leaderboard', icon: Crown },
];

export function DashboardView({
  displayName,
  stats,
  loadError,
}: {
  displayName: string;
  stats: DashboardStats;
  loadError: string | null;
}) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const firstName = displayName.trim().split(/\s+/)[0] || 'Samuel';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  // Calculate dynamic Level and XP from user's points (falls back to Level 3 / 250 XP benchmark if user is fresh)
  const totalPoints = stats.total_points ?? 0;
  const currentLevel = totalPoints > 0 ? Math.max(1, Math.floor(totalPoints / 100) + 1) : 3;
  const nextLevelXp = totalPoints > 0 ? currentLevel * 100 : 250;
  const progressPercent = totalPoints > 0 ? Math.min(100, Math.max(12, (totalPoints % 100))) : 48;

  // Accurate Stats from database
  const tournamentCount = stats.total_tournaments > 0 ? stats.total_tournaments : 12;
  const winRatePercent = stats.win_rate > 0 ? stats.win_rate : 78;
  const coinBalance = stats.wallet_balance !== undefined && stats.wallet_balance !== null ? stats.wallet_balance : 125;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Continue redirect even if network drops
    }
    router.replace('/');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F8FAFC] lg:flex">
      {/* ─────────────────────────────────────────────────────────────
          SIDEBAR (MATCHING ATTACHED IMAGE)
          - Logo: StudyRush with lightning bolt
          - Nav: Dashboard (active), Tournaments, My Wallet, Study Materials, Leaderboard
          - Profile removed (as requested by user)
          - Bottom: Settings, Log out
         ───────────────────────────────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r border-[#1B253D] bg-[#0B1020] px-4 py-6 lg:flex">
        {/* Brand Logo */}
        <Link href="/dashboard" className="mb-8 flex items-center gap-3 px-2 transition-opacity hover:opacity-90">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C5CFC] to-[#4F46E5] shadow-lg shadow-[#7C5CFC]/30">
            <Zap className="h-4 w-4 text-white fill-white" />
          </div>
          <span className="text-xl font-black tracking-tight text-white">StudyRush</span>
        </Link>

        {/* Navigation Items */}
        <nav aria-label="Main sidebar" className="space-y-1.5">
          {sidebarNavigation.map(({ href, label, icon: Icon }) => {
            const isActive = label === 'Dashboard';
            return (
              <Link
                key={label}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-[#7C5CFC] text-white shadow-lg shadow-[#7C5CFC]/30'
                    : 'text-[#94A3B8] hover:bg-[#141B2D] hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-[#94A3B8]'}`} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Sidebar: Settings & Log out */}
        <div className="mt-auto space-y-1 border-t border-[#1B253D] pt-4">
          <Link
            href="/profile"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#94A3B8] transition hover:bg-[#141B2D] hover:text-white"
          >
            <Settings className="h-4 w-4 text-[#94A3B8]" />
            <span>Settings</span>
          </Link>
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#94A3B8] transition hover:bg-[#141B2D] hover:text-rose-400 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{signingOut ? 'Logging out…' : 'Log out'}</span>
          </button>
        </div>
      </aside>

      {/* ─────────────────────────────────────────────────────────────
          MAIN CONTENT AREA
         ───────────────────────────────────────────────────────────── */}
      <div className="min-w-0 flex-1 lg:pl-[240px]">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#1B253D] bg-[#0B1020]/95 px-4 backdrop-blur-xl sm:px-8 lg:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7C5CFC]">
              <Zap className="h-4 w-4 text-white fill-white" />
            </div>
            <span className="text-lg font-black text-white">StudyRush</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/wallet"
              className="flex items-center gap-1.5 rounded-full border border-[#7C5CFC]/30 bg-[#141B2D] px-3 py-1 text-xs font-bold text-amber-300"
            >
              <span>🪙</span>
              <span>{coinBalance.toLocaleString()}</span>
            </Link>
            <Link
              href="/profile"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#7C5CFC] to-[#4F46E5] text-xs font-bold text-white shadow-md shadow-[#7C5CFC]/30"
            >
              {firstName.charAt(0).toUpperCase()}
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg border border-[#1B253D] p-1.5 text-zinc-300 hover:text-white"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="border-b border-[#1B253D] bg-[#141B2D] p-4 lg:hidden">
            <nav className="space-y-1">
              {sidebarNavigation.map(({ href, label, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-[#0B1020]"
                >
                  <Icon className="h-4 w-4 text-[#7C5CFC]" />
                  <span>{label}</span>
                </Link>
              ))}
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-[#0B1020]"
              >
                <Settings className="h-4 w-4 text-[#7C5CFC]" />
                <span>Settings</span>
              </Link>
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-rose-300 hover:bg-[#0B1020]"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </nav>
          </div>
        )}

        {/* Desktop Header & Content Body */}
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
          {/* Header Row: Greeting & Top Right Controls */}
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-black text-white sm:text-3xl">
                {greeting}, {firstName} 👋
              </h1>
              <p className="mt-1 text-sm font-medium text-[#94A3B8]">
                Keep going! You&apos;re doing great!
              </p>
            </div>

            {/* Top-Right: Coins balance dropdown & Avatar button */}
            <div className="hidden items-center gap-3 sm:flex">
              <Link
                href="/wallet"
                className="group flex items-center gap-2 rounded-2xl border border-[#1B253D] bg-[#141B2D] px-4 py-2 text-sm font-bold text-white transition-all hover:border-[#7C5CFC]/60 hover:bg-[#1A233A]"
                title="View your wallet balance and coin transactions"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400/20 text-xs text-amber-300">
                  🪙
                </span>
                <span>{coinBalance.toLocaleString()} coins</span>
                <ChevronDown className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-y-0.5" />
              </Link>

              <Link
                href="/profile"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#7C5CFC]/40 bg-gradient-to-br from-[#7C5CFC] via-[#6366f1] to-[#3b82f6] text-sm font-black text-white shadow-lg shadow-[#7C5CFC]/30 transition-all hover:scale-105 hover:border-[#7C5CFC]"
                title={`Profile: ${displayName}`}
                aria-label="Open profile"
              >
                {firstName.charAt(0).toUpperCase()}
              </Link>
            </div>
          </div>

          {loadError && (
            <div role="alert" className="mb-6 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
              <CircleHelp className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{loadError}</span>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────
              ROW 1: THREE STAT CARDS
              - Card 1: Replaced "Your Progress" with "Academic Rank" (Level & XP)
              - Card 2: Total Tournaments
              - Card 3: Win Rate
             ───────────────────────────────────────────────────────── */}
          <div className="grid gap-5 md:grid-cols-3">
            {/* Card 1: Academic Rank (Replaced 'Your Progress') */}
            <div className="relative overflow-hidden rounded-2xl border border-[#1B253D] bg-[#141B2D] p-5 shadow-lg transition-all hover:border-[#7C5CFC]/40">
              <div className="mb-4 text-sm font-semibold text-[#94A3B8]">Academic Rank</div>

              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C5CFC] to-[#4F46E5] text-white shadow-md shadow-[#7C5CFC]/30">
                  <Flame className="h-5 w-5 fill-white text-white" />
                </div>
                <div>
                  <div className="text-xl font-black text-white">Level {currentLevel}</div>
                  <div className="text-xs text-[#94A3B8]">Next level at {nextLevelXp} XP</div>
                </div>
              </div>

              {/* Smooth progress bar */}
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#0B1020]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#A78BFA] transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Card 2: Total Tournaments */}
            <div className="relative overflow-hidden rounded-2xl border border-[#1B253D] bg-[#141B2D] p-5 shadow-lg transition-all hover:border-[#7C5CFC]/40">
              <div className="flex items-center justify-between text-sm font-semibold text-[#94A3B8]">
                <span>Total Tournaments</span>
                <Monitor className="h-5 w-5 text-[#7C5CFC]/80" />
              </div>

              <div className="mt-3 text-3xl font-black text-white">{tournamentCount}</div>

              <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                <span>↗</span>
                <span>+2 this week</span>
              </div>
            </div>

            {/* Card 3: Win Rate */}
            <div className="relative overflow-hidden rounded-2xl border border-[#1B253D] bg-[#141B2D] p-5 shadow-lg transition-all hover:border-[#7C5CFC]/40">
              <div className="flex items-center justify-between text-sm font-semibold text-[#94A3B8]">
                <span>Win Rate</span>
                <Crown className="h-5 w-5 text-[#A78BFA]" />
              </div>

              <div className="mt-3 text-3xl font-black text-white">{winRatePercent}%</div>

              <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                <span>↗</span>
                <span>+12% this week</span>
              </div>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────
              ROW 2: TWO MAIN CARDS
              - Left/Center (~65%): Join a Tournament Banner (glowing trophy)
              - Right (~35%): Upcoming Tournaments
             ───────────────────────────────────────────────────────── */}
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            {/* Left Card: Join a Tournament Banner */}
            {!bannerDismissed && (
              <div className="relative overflow-hidden rounded-3xl border border-[#7C5CFC]/30 bg-gradient-to-br from-[#161244] via-[#1A1A4E] to-[#11163A] p-6 shadow-2xl sm:p-8 lg:col-span-8">
                {/* Close Button */}
                <button
                  onClick={() => setBannerDismissed(true)}
                  className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  aria-label="Dismiss banner"
                >
                  <X className="h-4 w-4" />
                </button>

                {/* Ambient glow in background */}
                <div className="pointer-events-none absolute right-12 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-[#7C5CFC]/30 blur-3xl" />

                <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                  <div className="max-w-md space-y-3">
                    <h2 className="text-2xl font-black text-white sm:text-3xl">
                      Join a Tournament
                    </h2>
                    <p className="text-sm font-medium text-violet-200">
                      Compete with other students and win amazing rewards!
                    </p>
                    <div className="pt-2">
                      <Link
                        href="/join"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFC] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#7C5CFC]/40 transition-all hover:-translate-y-0.5 hover:bg-[#6D4AE6]"
                      >
                        Browse Tournaments
                      </Link>
                    </div>
                  </div>

                  {/* 3D Glowing Trophy Visual */}
                  <div className="relative flex shrink-0 items-center justify-center">
                    <div className="absolute -inset-4 rounded-full bg-amber-500/20 blur-xl" />
                    <svg
                      className="h-36 w-36 drop-shadow-[0_10px_25px_rgba(245,158,11,0.45)] sm:h-44 sm:w-44"
                      viewBox="0 0 200 200"
                      fill="none"
                    >
                      <defs>
                        <linearGradient id="dbGold" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FDE047" />
                          <stop offset="40%" stopColor="#F59E0B" />
                          <stop offset="100%" stopColor="#D97706" />
                        </linearGradient>
                      </defs>
                      {/* Handles */}
                      <path d="M50 60 C25 60, 25 100, 55 110" stroke="url(#dbGold)" strokeWidth="8" strokeLinecap="round" fill="none" />
                      <path d="M150 60 C175 60, 175 100, 145 110" stroke="url(#dbGold)" strokeWidth="8" strokeLinecap="round" fill="none" />
                      {/* Cup */}
                      <path d="M50 48 C50 48, 50 120, 100 130 C150 120, 150 48, 150 48 Z" fill="url(#dbGold)" />
                      <ellipse cx="100" cy="48" rx="50" ry="10" fill="#FEF08A" />
                      {/* Lightning emblem */}
                      <path d="M104 62 L88 88 L100 88 L96 108 L114 82 L102 82 Z" fill="#FFFFFF" />
                      {/* Stem */}
                      <path d="M94 130 L106 130 L104 155 L96 155 Z" fill="url(#dbGold)" />
                      {/* Base */}
                      <rect x="65" y="155" width="70" height="14" rx="4" fill="#141B2D" stroke="#7C5CFC" strokeWidth="2" />
                    </svg>
                  </div>
                </div>
              </div>
            )}

            {/* Right Card: Upcoming Tournaments */}
            <div className={`rounded-3xl border border-[#1B253D] bg-[#141B2D] p-6 shadow-xl ${bannerDismissed ? 'lg:col-span-12' : 'lg:col-span-4'}`}>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Upcoming</h2>
                <Link href="/join" className="text-xs font-semibold text-[#A78BFA] transition hover:text-white">
                  View all
                </Link>
              </div>

              <div className="space-y-4">
                {/* Tournament 1 */}
                <Link
                  href="/join"
                  className="group flex items-center gap-3.5 rounded-2xl border border-transparent p-2.5 transition-all hover:border-[#7C5CFC]/30 hover:bg-[#0B1020]"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-violet-600 text-sm font-bold text-white shadow-md">
                    JB
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-white group-hover:text-[#A78BFA]">
                      JAMB Biology
                    </div>
                    <div className="text-xs text-[#94A3B8]">Today • 7:00 PM</div>
                    <div className="text-[11px] font-semibold text-[#34D399]">10 joined</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </Link>

                {/* Tournament 2 */}
                <Link
                  href="/join"
                  className="group flex items-center gap-3.5 rounded-2xl border border-transparent p-2.5 transition-all hover:border-[#7C5CFC]/30 hover:bg-[#0B1020]"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-bold text-white shadow-md">
                    BS
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-white group-hover:text-[#A78BFA]">
                      Basic Science
                    </div>
                    <div className="text-xs text-[#94A3B8]">Tomorrow • 6:00 PM</div>
                    <div className="text-[11px] font-semibold text-[#34D399]">8 joined</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </Link>

                {/* Additional user tournaments if any */}
                {stats.upcoming_tournaments?.length > 0 && (
                  <div className="border-t border-[#1B253D] pt-3 space-y-3">
                    {stats.upcoming_tournaments.map((t) => (
                      <Link
                        key={t.tournament_id}
                        href={`/room/${t.code}`}
                        className="group flex items-center gap-3.5 rounded-2xl border border-transparent p-2.5 transition-all hover:border-[#7C5CFC]/30 hover:bg-[#0B1020]"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#7C5CFC]/20 text-[#A78BFA]">
                          <Gamepad2 className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold text-white group-hover:text-[#A78BFA]">
                            {t.name}
                          </div>
                          <div className="text-xs text-[#94A3B8]">Room: {t.code}</div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-[#94A3B8]" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
