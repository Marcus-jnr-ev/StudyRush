'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        throw updateError;
      }

      setMessage('Password updated successfully.');
      router.push('/auth/signin');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.22),transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.14),transparent_22%),linear-gradient(180deg,#090d1a_0%,#0b1125_100%)] p-4 text-zinc-100">
      <div className="w-full max-w-5xl">
        <Link href="/auth/signin" className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Card className="hidden min-h-[560px] border-violet-500/20 bg-[linear-gradient(180deg,rgba(11,16,32,0.94),rgba(12,19,35,0.9))] p-7 lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-200">
                <ShieldCheck className="h-3.5 w-3.5" /> Secure reset
              </div>

              <h1 className="max-w-sm text-4xl font-black leading-[1.08] tracking-tight text-white">
                Set a stronger
                <span className="mt-2 block bg-gradient-to-r from-violet-300 via-indigo-300 to-blue-300 bg-clip-text text-transparent">
                  password.
                </span>
              </h1>

              <p className="mt-4 max-w-md text-sm leading-6 text-zinc-300">
                Choose a new password to protect your study progress, tournament history, and leaderboard profile.
              </p>
            </div>

            <div className="rounded-[26px] border border-violet-500/20 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.18),transparent_30%),linear-gradient(180deg,#0d152e_0%,#101a34_100%)] p-5 shadow-[0_28px_60px_rgba(76,29,149,0.25)]">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Protected account</div>
                    <div className="text-[10px] text-zinc-400">Access safeguarded</div>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-300">
                  Secure
                </span>
              </div>
            </div>
          </Card>

          <Card className="border-violet-500/20 bg-[linear-gradient(180deg,rgba(9,15,29,0.96),rgba(12,18,31,0.94))] p-6 shadow-[0_30px_80px_rgba(91,33,182,0.25)] sm:p-7">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-blue-500 shadow-lg shadow-violet-500/30">
                <Lock className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-white">Reset password</h1>
              <p className="mt-2 text-sm text-zinc-400">Choose a new password for your account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="New password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a new password"
                required
              />

              <Input
                label="Confirm password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Updating password…</>
                ) : (
                  <><Lock className="h-4 w-4" /> Reset password</>
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-zinc-400">
              Back to{' '}
              <Link href="/auth/signin" className="font-semibold text-violet-300 transition-colors hover:text-violet-200">
                sign in
              </Link>
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}
          </Card>
        </div>
      </div>
    </main>
  );
}
