'use client';

import { usePathname } from 'next/navigation';

export function Footer() {
  const pathname = usePathname();

  // Hide global footer on landing page, dashboard and game rooms
  if (pathname === '/' || pathname?.startsWith('/dashboard') || pathname?.startsWith('/room')) {
    return null;
  }

  return (
    <footer className="border-t border-[#7C5CFC]/15 bg-[#0B1020]/90 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-sm text-zinc-400 sm:flex-row sm:text-left sm:px-6 lg:px-8">
        <p>StudyRush © {new Date().getFullYear()} — Built for fast, competitive learning.</p>
        <div className="flex items-center gap-4">
          <a href="/auth/signup" className="transition-colors hover:text-[#A78BFA]">Get started</a>
          <a href="/wallet" className="transition-colors hover:text-[#A78BFA]">Wallet</a>
        </div>
      </div>
    </footer>
  );
}
