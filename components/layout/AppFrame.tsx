'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isStandalonePage = pathname === '/' || pathname === '/dashboard';

  if (isStandalonePage) return children;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[28rem] bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.16),transparent_40%),radial-gradient(circle_at_80%_20%,_rgba(168,85,247,0.12),transparent_24%)]" />
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar />
        <main className="mx-auto flex w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
        <Footer />
      </div>
    </>
  );
}