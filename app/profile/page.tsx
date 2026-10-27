import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, UserRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/auth/signin?next=%2Fprofile');
  }

  const displayName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student';

  return (
    <main className="min-h-screen w-full bg-[#07101f] px-4 py-8 text-[#f8fafc] sm:px-7">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <section className="border border-[#263958] bg-[#0b1729] p-6 sm:p-8">
          <div className="flex items-center gap-4 border-b border-white/10 pb-6">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-violet-300/40 bg-[#40289a] text-xl font-bold text-white">
              {displayName.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="text-xs text-slate-400">StudyRush account</p>
              <h1 className="mt-1 text-2xl font-bold">{displayName}</h1>
            </div>
          </div>
          <div className="mt-6 flex items-center gap-3 text-sm">
            <UserRound className="h-4 w-4 text-violet-300" />
            <span className="text-slate-400">Email</span>
            <span className="ml-auto text-slate-200">{user.email || 'Not provided'}</span>
          </div>
        </section>
      </div>
    </main>
  );
}