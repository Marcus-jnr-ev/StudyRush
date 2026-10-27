'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const pathname = usePathname();

  // Hide global navbar on landing page (has its own hero navbar) and dashboard/game rooms (have dedicated app shell)
  if (pathname === '/' || pathname?.startsWith('/dashboard') || pathname?.startsWith('/room')) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#7C5CFC]/15 bg-[#0B1020]/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 text-white transition-opacity hover:opacity-90">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C5CFC] via-[#6366f1] to-[#3b82f6] shadow-lg shadow-[#7C5CFC]/30">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-black tracking-tight text-[#F8FAFC]">StudyRush</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-zinc-300 md:flex">
          <Link href="/create" className="transition-colors hover:text-white">Create</Link>
          <Link href="/join" className="transition-colors hover:text-white">Join</Link>
          <Link href="/wallet" className="transition-colors hover:text-white">Wallet</Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/auth/signin" className="hidden text-sm font-medium text-zinc-300 transition-colors hover:text-white sm:inline-flex">
            Sign in
          </Link>
          <Link href="/auth/signup">
            <Button variant="primary" size="sm" className="bg-[#7C5CFC] hover:bg-[#6D4AE6] shadow-[#7C5CFC]/25">
              <Sparkles className="h-3.5 w-3.5" />
              Start free
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
