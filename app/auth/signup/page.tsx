'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Chrome, Loader2, ShieldCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.fullName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        throw signUpError;
      }

      if (data.session) {
        router.replace('/dashboard');
        router.refresh();
        return;
      }

      setMessage('Account created. Check your inbox to confirm your email. You will be taken to your dashboard after confirming.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.22),transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.14),transparent_22%),linear-gradient(180deg,#090d1a_0%,#0b1125_100%)] p-4 text-zinc-100">
      <div className="w-full max-w-5xl">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Card className="hidden min-h-[700px] border-violet-500/20 bg-[linear-gradient(180deg,rgba(11,16,32,0.94),rgba(12,19,35,0.9))] p-7 lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-200">
                <ShieldCheck className="h-3.5 w-3.5" /> StudyRush
              </div>

              <h1 className="max-w-sm text-4xl font-black leading-[1.08] tracking-tight text-white">
                Get ready to
                <span className="mt-2 block bg-gradient-to-r from-violet-300 via-indigo-300 to-blue-300 bg-clip-text text-transparent">
                  dominate your next study sprint.
                </span>
              </h1>

              <p className="mt-4 max-w-md text-sm leading-6 text-zinc-300">
                Create your account to host tournaments, join live rooms, and start building your study streak with classmates and friends.
              </p>
            </div>

            <div className="rounded-[26px] border border-violet-500/20 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.18),transparent_30%),linear-gradient(180deg,#0d152e_0%,#101a34_100%)] p-5 shadow-[0_28px_60px_rgba(76,29,149,0.25)]">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Fast setup</div>
                    <div className="text-[10px] text-zinc-400">Build your athlete profile</div>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-300">
                  Ready
                </span>
              </div>

              <div className="space-y-3">
                {['Study materials', 'Live rooms', 'Leaderboard access'].map((item, index) => (
                  <div key={item} className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-400 text-[10px] font-bold text-white">
                      {index + 1}
                    </div>
                    <span className="text-sm text-zinc-200">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="border-violet-500/20 bg-[linear-gradient(180deg,rgba(9,15,29,0.96),rgba(12,18,31,0.94))] p-6 shadow-[0_30px_80px_rgba(91,33,182,0.25)] sm:p-7">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-blue-500 shadow-lg shadow-violet-500/30">
                <UserPlus className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-white">Create account</h1>
              <p className="mt-2 text-sm text-zinc-400">Start hosting and joining live study tournaments</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full name"
                type="text"
                value={form.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                placeholder="Your full name"
                required
              />

              <Input
                label="Email"
                type="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="you@example.com"
                required
              />

              <Input
                label="Password"
                type="password"
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Create a password"
                required
              />

              <Input
                label="Confirm password"
                type="password"
                value={form.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                placeholder="Re-enter your password"
                required
              />

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
                ) : (
                  <><UserPlus className="h-4 w-4" /> Create account</>
                )}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              <div className="h-px flex-1 bg-zinc-800" />
              <span>Or</span>
              <div className="h-px flex-1 bg-zinc-800" />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="secondary" size="md" className="w-full gap-2">
                <Chrome className="h-4 w-4" /> Google
              </Button>
              <Button variant="secondary" size="md" className="w-full gap-2">
                <ShieldCheck className="h-4 w-4" /> Apple
              </Button>
            </div>

            <p className="mt-6 text-center text-sm text-zinc-400">
              Already have an account?{' '}
              <Link href="/auth/signin" className="font-semibold text-violet-300 transition-colors hover:text-violet-200">
                Sign in
              </Link>
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4" />
                <span>{message}</span>
              </div>
            )}
          </Card>
        </div>
      </div>
    </main>
  );
}
