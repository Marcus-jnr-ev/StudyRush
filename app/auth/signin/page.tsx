'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Chrome, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';

const subscribeToLocation = () => () => {};
const getCallbackError = () => new URLSearchParams(window.location.search).get('error') === 'callback';
const getServerCallbackError = () => false;

export default function SignInPage() {
  const router = useRouter();
  const callbackError = useSyncExternalStore(
    subscribeToLocation,
    getCallbackError,
    getServerCallbackError
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      setMessage('Signed in successfully.');
      router.replace('/dashboard');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignIn = async (provider: 'google' | 'apple') => {
    setError('');
    setMessage('');
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (oauthError) throw oauthError;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : `Unable to sign in with ${provider}.`);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.22),transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.14),transparent_22%),linear-gradient(180deg,#090d1a_0%,#0b1125_100%)] p-4 text-zinc-100">
      <div className="w-full max-w-5xl">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Card className="hidden min-h-[640px] border-violet-500/20 bg-[linear-gradient(180deg,rgba(11,16,32,0.94),rgba(12,19,35,0.9))] p-7 lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-200">
                <ShieldCheck className="h-3.5 w-3.5" /> StudyRush
              </div>

              <h1 className="max-w-sm text-4xl font-black leading-[1.08] tracking-tight text-white">
                Study together.<br />
                <span className="bg-gradient-to-r from-violet-300 via-indigo-300 to-blue-300 bg-clip-text text-transparent">
                  Think fast. Win.
                </span>
              </h1>

              <p className="mt-4 max-w-md text-sm leading-6 text-zinc-300">
                Turn your study material into fast, live competition. Join tournaments, challenge classmates, and keep your momentum going.
              </p>
            </div>

            <div className="relative overflow-hidden rounded-[26px] border border-violet-500/20 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.18),transparent_30%),linear-gradient(180deg,#0d152e_0%,#101a34_100%)] p-5 shadow-[0_28px_60px_rgba(76,29,149,0.25)]">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Leaderboard</div>
                    <div className="text-[10px] text-zinc-400">Top learner this week</div>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-300">
                  Live
                </span>
              </div>

              <div className="space-y-3">
                {['Samuel', 'David', 'Kevin'].map((name, index) => (
                  <div key={name} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-xs font-bold text-white">
                        {name[0]}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">{name}</div>
                        <div className="text-[10px] text-zinc-400">Level {index + 2}</div>
                      </div>
                    </div>
                    <div className="text-sm font-bold text-violet-200">{920 - index * 40}</div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="border-violet-500/20 bg-[linear-gradient(180deg,rgba(9,15,29,0.96),rgba(12,18,31,0.94))] p-6 shadow-[0_30px_80px_rgba(91,33,182,0.25)] sm:p-7">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-blue-500 shadow-lg shadow-violet-500/30">
                <ShieldCheck className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-white">Welcome back</h1>
              <p className="mt-2 text-sm text-zinc-400">Sign in to continue your study journey</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />

              <div className="space-y-1.5">
                <Input
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <div className="flex justify-end">
                  <Link href="/auth/forgot-password" className="text-xs font-medium text-violet-300 transition-colors hover:text-violet-200">
                    Forgot password?
                  </Link>
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</>
                ) : (
                  <><Mail className="h-4 w-4" /> Sign in</>
                )}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              <div className="h-px flex-1 bg-zinc-800" />
              <span>Or</span>
              <div className="h-px flex-1 bg-zinc-800" />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="button" variant="secondary" size="md" className="w-full gap-2" onClick={() => handleOAuthSignIn('google')}>
                <Chrome className="h-4 w-4" /> Google
              </Button>
              <Button type="button" variant="secondary" size="md" className="w-full gap-2" onClick={() => handleOAuthSignIn('apple')}>
                <Lock className="h-4 w-4" /> Apple
              </Button>
            </div>

            <p className="mt-6 text-center text-sm text-zinc-400">
              Need an account?{' '}
              <Link href="/auth/signup" className="font-semibold text-violet-300 transition-colors hover:text-violet-200">
                Sign up
              </Link>
            </p>

            {(error || callbackError) && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error || 'We could not complete sign-in. Please try again.'}</span>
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
