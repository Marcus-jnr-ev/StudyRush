import Link from 'next/link';
import { ArrowLeft, KeyRound, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function AuthPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.22),transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.14),transparent_22%),linear-gradient(180deg,#090d1a_0%,#0b1125_100%)] p-4 text-zinc-100">
      <div className="w-full max-w-xl">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <Card className="border-violet-500/20 bg-[linear-gradient(180deg,rgba(9,15,29,0.96),rgba(12,18,31,0.94))] p-6 sm:p-7">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-blue-500 shadow-lg shadow-violet-500/30">
              <KeyRound className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white">Account access</h1>
            <p className="mt-2 text-sm text-zinc-400">Choose how you want to continue</p>
          </div>

          <div className="space-y-3">
            <Link href="/auth/signin" className="block">
              <Button variant="primary" size="lg" className="w-full gap-2">
                <LogIn className="h-4 w-4" /> Sign in
              </Button>
            </Link>

            <Link href="/auth/signup" className="block">
              <Button variant="secondary" size="lg" className="w-full gap-2">
                <UserPlus className="h-4 w-4" /> Create account
              </Button>
            </Link>

            <Link href="/auth/forgot-password" className="block">
              <Button variant="ghost" size="lg" className="w-full gap-2 text-zinc-200">
                <ShieldCheck className="h-4 w-4" /> Forgot password
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
