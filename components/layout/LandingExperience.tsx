'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BrainCircuit,
  Check,
  Clock3,
  Crown,
  Gamepad2,
  Medal,
  ShieldCheck,
  Smartphone,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';

const metrics = [
  { icon: Users, value: '5K+', label: 'Active students' },
  { icon: Trophy, value: '1K+', label: 'Tournaments' },
  { icon: Medal, value: '98%', label: 'Satisfaction rate' },
];

const features = [
  {
    icon: Gamepad2,
    eyebrow: '01 / COMPETE',
    title: 'Competitive',
    description: 'Turn revision into a live tournament. Play together, climb the table, and earn every point.',
    color: 'text-cyan-300',
    border: 'border-cyan-300/25',
    glow: 'from-cyan-400/15',
  },
  {
    icon: BrainCircuit,
    eyebrow: '02 / CREATE',
    title: 'AI powered',
    description: 'Bring your notes. StudyRush turns your course material into focused, ready-to-play questions.',
    color: 'text-violet-300',
    border: 'border-violet-300/25',
    glow: 'from-violet-400/15',
  },
  {
    icon: ShieldCheck,
    eyebrow: '03 / TRUST',
    title: 'Secure by design',
    description: 'Private rooms keep your group close, while answers stay hidden until each round is revealed.',
    color: 'text-emerald-300',
    border: 'border-emerald-300/25',
    glow: 'from-emerald-400/15',
  },
  {
    icon: Smartphone,
    eyebrow: '04 / PLAY',
    title: 'Made for mobile',
    description: 'Join from the device in your hand. Clear questions and quick rounds work wherever you study.',
    color: 'text-amber-200',
    border: 'border-amber-200/25',
    glow: 'from-amber-300/15',
  },
];

const answerOptions = [
  { letter: 'A', label: 'Protein synthesis', state: 'idle' },
  { letter: 'B', label: 'Cellular respiration', state: 'correct' },
  { letter: 'C', label: 'Lipid storage', state: 'idle' },
  { letter: 'D', label: 'Cell division', state: 'idle' },
];

export function LandingExperience() {
  return (
    <main className="w-full overflow-hidden bg-[#070a18] text-[#f8faff]">
      <section id="top" className="relative isolate min-h-[760px] overflow-hidden border-b border-white/10 lg:min-h-[820px]">
        <div className="absolute inset-0 -z-20 bg-[#080b1e] bg-[url('/studyrush-study-scene.png')] bg-cover bg-[center_42%]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#070a18_0%,rgba(7,10,24,0.97)_27%,rgba(7,10,24,0.78)_50%,rgba(7,10,24,0.18)_100%)]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#070a18_0%,transparent_35%,rgba(7,10,24,0.18)_100%)]" />

        <div className="mx-auto flex min-h-[760px] max-w-[1500px] flex-col px-5 sm:px-9 lg:min-h-[820px] lg:px-14">
          <header className="flex items-center justify-between gap-5 border-b border-white/10 py-6">
            <Link href="/" className="group flex shrink-0 items-center gap-3" aria-label="StudyRush home">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#754bff] shadow-[0_0_34px_rgba(117,75,255,0.55)]">
                <Zap className="h-6 w-6 fill-white text-white" />
              </span>
              <span className="text-2xl font-black tracking-tight sm:text-3xl">
                Study<span className="text-[#a88bff]">Rush</span>
              </span>
            </Link>

            <nav className="hidden items-center gap-7 text-xs font-medium text-slate-300 lg:flex">
              <a href="#top" className="transition-colors hover:text-white">Home</a>
              <a href="#experience" className="transition-colors hover:text-white">Tournaments</a>
              <a href="#features" className="transition-colors hover:text-white">Why us</a>
              <a href="#site-footer" className="transition-colors hover:text-white">Footer</a>
            </nav>

            <Link href="/auth/signin" className="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-white/20 bg-[#0b1026]/70 px-4 text-sm font-semibold text-white transition hover:border-violet-300/70 hover:bg-white/10">
              Log in
            </Link>
          </header>

          <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(360px,0.68fr)] lg:py-16">
            <div className="max-w-[650px]">
              <div className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#c2d2ff]">
                <span className="h-px w-8 bg-[#9d7bff]" />
                Study together. Think fast. Win.
              </div>
              <h1 className="text-5xl font-black leading-[0.98] sm:text-6xl lg:text-[76px]">
                Turn your
                <span className="block text-[#a88bff]">knowledge into</span>
                victories.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                Turn your study material into live quiz tournaments. Challenge your friends, race the clock, and see what you really know.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/auth/signup" className="inline-flex min-h-12 items-center gap-3 rounded-lg bg-[#754bff] px-5 text-sm font-bold text-white shadow-[0_10px_32px_rgba(104,62,255,0.3)] transition hover:-translate-y-0.5 hover:bg-[#835eff]">
                  Get started free <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#experience" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/20 bg-[#0b1026]/60 px-5 text-sm font-semibold text-slate-100 transition hover:border-white/40 hover:bg-white/10">
                  Explore the game <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-12 grid max-w-[570px] grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
                {metrics.map(({ icon: Icon, value, label }) => (
                  <div key={label} className="px-3 first:pl-0 last:pr-0 sm:px-5">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-[#a88bff]" />
                      <span className="text-2xl font-black sm:text-3xl">{value}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400 sm:text-xs">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="hidden justify-end lg:flex">
              <div className="w-full max-w-[330px] border-l border-violet-300/40 py-2 pl-6">
                <div className="mb-5 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  <span>Live leaderboard</span>
                  <span className="flex items-center gap-1.5 text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Live</span>
                </div>
                <div className="space-y-3">
                  {[
                    { rank: '01', name: 'Samuel', score: '960 pts', color: 'text-amber-200' },
                    { rank: '02', name: 'David', score: '942 pts', color: 'text-slate-200' },
                    { rank: '03', name: 'Precious', score: '918 pts', color: 'text-orange-300' },
                  ].map((player) => (
                    <div key={player.name} className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-3">
                        <span className={`font-mono text-xs ${player.color}`}>{player.rank}</span>
                        <span className="text-sm font-semibold">{player.name}</span>
                      </div>
                      <span className="font-mono text-xs text-violet-200">{player.score}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-5 text-xs leading-5 text-slate-400">Every round moves the board. Keep your focus and make your next answer count.</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 py-4 text-[10px] uppercase tracking-[0.16em] text-slate-400">
            <span>Built for study groups that bring the energy</span>
            <span className="hidden items-center gap-2 sm:flex"><span className="h-px w-8 bg-violet-400" /> Scroll to explore</span>
          </div>
        </div>
      </section>

      <section id="experience" className="relative border-b border-white/10 bg-[#0a0e22] px-5 py-20 sm:px-9 lg:px-14 lg:py-28">
        <div className="mx-auto grid max-w-[1320px] items-center gap-12 lg:grid-cols-[0.76fr_1.24fr] lg:gap-16">
          <div className="max-w-[470px]">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9e83ff]">A better kind of study group</p>
            <h2 className="mt-5 text-4xl font-black leading-tight sm:text-5xl">From your notes to the <span className="text-[#a88bff]">hot seat.</span></h2>
            <p className="mt-5 text-base leading-7 text-slate-300">Host a private room, bring your classmates together, then turn what you are learning into a fast, friendly competition.</p>
            <div className="mt-8 space-y-4 text-sm text-slate-200">
              {['Upload course material', 'Invite your study group', 'Play timed rounds together'].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-300/10 text-emerald-200"><Check className="h-3.5 w-3.5" /></span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[760px] border border-[#34406d] bg-[#0b1128] p-4 shadow-[0_30px_100px_rgba(25,18,87,0.24)] sm:p-6">
            <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-200"><Zap className="h-4 w-4" /></span>
                <div>
                  <p className="text-sm font-bold">JAMB Biology Tournament</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">Room RUSH01 · 3 players</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 px-2.5 py-1 text-[10px] font-semibold text-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Live</span>
            </div>

            <div className="grid gap-6 md:grid-cols-[1fr_190px]">
              <div>
                <div className="mb-4 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  <span>Question 06 / 10</span>
                  <span className="inline-flex items-center gap-1.5 text-rose-300"><Clock3 className="h-3.5 w-3.5" /> 00:12</span>
                </div>
                <h3 className="max-w-md text-xl font-bold leading-snug sm:text-2xl">What is the main function of the mitochondria in a cell?</h3>
                <div className="mt-5 space-y-2.5">
                  {answerOptions.map((option) => (
                    <div key={option.letter} className={`flex items-center gap-3 border px-3 py-2.5 text-xs sm:text-sm ${option.state === 'correct' ? 'border-emerald-300/70 bg-emerald-400/10 text-white' : 'border-white/10 bg-white/[0.025] text-slate-300'}`}>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center border text-[10px] font-bold ${option.state === 'correct' ? 'border-emerald-300 bg-emerald-300 text-[#081017]' : 'border-white/15 text-slate-400'}`}>{option.letter}</span>
                      {option.label}
                      {option.state === 'correct' && <Check className="ml-auto h-4 w-4 text-emerald-200" />}
                    </div>
                  ))}
                </div>
              </div>

              <aside className="border-t border-white/10 pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Top players</p>
                <div className="space-y-4">
                  {[
                    { name: 'Samuel', pts: '960', medal: 'text-amber-200' },
                    { name: 'David', pts: '942', medal: 'text-slate-300' },
                    { name: 'Precious', pts: '918', medal: 'text-orange-300' },
                  ].map((player, index) => (
                    <div key={player.name} className="flex items-center gap-2.5">
                      <Crown className={`h-3.5 w-3.5 ${player.medal}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">{player.name}</p>
                        <div className="mt-1 h-1 w-full bg-white/10"><div className="h-full bg-violet-400" style={{ width: `${95 - index * 12}%` }} /></div>
                      </div>
                      <span className="font-mono text-[10px] text-slate-300">{player.pts}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 border border-violet-300/25 bg-violet-400/[0.06] p-3">
                  <p className="text-[10px] text-slate-400">Your place</p>
                  <p className="mt-1 text-sm font-bold text-violet-200">2nd place <span className="text-slate-400">· 840 pts</span></p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-b border-white/10 bg-[#080c1c] px-5 py-20 sm:px-9 lg:px-14 lg:py-24">
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9e83ff]">Why StudyRush</p>
              <h2 className="mt-3 text-3xl font-black sm:text-4xl">Your next study session, upgraded.</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-slate-400">The tools to make learning more social, focused, and rewarding.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {features.map(({ icon: Icon, eyebrow, title, description, color, border, glow }) => (
              <article key={title} className={`group relative flex min-h-[270px] flex-col justify-between overflow-hidden border ${border} bg-gradient-to-br ${glow} via-[#10172b] to-[#0a0e1d] p-6 transition-colors hover:bg-[#121a30] sm:p-7`}>
                <div className="flex items-start justify-between">
                  <span className={`flex h-12 w-12 items-center justify-center border ${border} bg-[#080c1c]/60 ${color}`}><Icon className="h-6 w-6" /></span>
                  <span className="font-mono text-[9px] tracking-[0.15em] text-slate-500">{eyebrow}</span>
                </div>
                <div className="mt-10">
                  <h3 className="text-xl font-bold">{title}</h3>
                  <p className="mt-3 max-w-[260px] text-sm leading-6 text-slate-400">{description}</p>
                </div>
                <div className={`absolute bottom-0 left-0 h-[2px] w-0 bg-current ${color} transition-all duration-300 group-hover:w-full`} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="progress" className="relative isolate min-h-[310px] overflow-hidden border-b border-white/10 bg-[#11104a] px-5 py-16 sm:px-9 lg:px-14 lg:py-20">
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(105deg,#251072_0%,#171056_42%,#091930_100%)]" />
        <div className="absolute inset-y-0 right-0 -z-10 w-[45%] bg-[linear-gradient(135deg,transparent_25%,rgba(80,178,255,0.14)_25%,rgba(80,178,255,0.14)_26%,transparent_26%,transparent_52%,rgba(163,126,255,0.12)_52%,rgba(163,126,255,0.12)_53%,transparent_53%)]" />
        <div className="mx-auto flex min-h-[210px] max-w-[1320px] flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-200">Learn it. Prove it. Own it.</p>
            <h2 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">Same you. <span className="text-[#c6b7ff]">Smarter, faster, stronger.</span></h2>
          </div>
          <Link href="/auth/signup" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 self-start border border-white/25 bg-[#080d20]/40 px-5 text-sm font-bold transition hover:border-white/60 hover:bg-white/10 md:self-auto">
            Start a tournament <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer id="site-footer" className="bg-[#060815] px-5 py-8 sm:px-9 lg:px-14">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-black">
            <Zap className="h-5 w-5 fill-violet-400 text-violet-400" />
            Study<span className="text-[#a88bff]">Rush</span>
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-slate-400">
            <Link href="/auth/signup" className="transition hover:text-white">Host a game</Link>
            <Link href="/auth/signup" className="transition hover:text-white">Join a room</Link>
            <Link href="/auth/signup" className="transition hover:text-white">Wallet</Link>
            <Link href="/auth/signin" className="transition hover:text-white">Log in</Link>
          </nav>
          <p className="text-xs text-slate-500">StudyRush © {new Date().getFullYear()}</p>
        </div>
      </footer>
    </main>
  );
}