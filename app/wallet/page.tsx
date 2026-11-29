'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Coins, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { COIN_PACKAGES } from '@/lib/coins/config';

export default function WalletPage() {
  const router = useRouter();
  const [balance, setBalance] = useState<number>(0);
  const [processing, setProcessing] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const loadBalance = useCallback(async () => {
    const res = await fetch('/api/coins/balance');
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.error || 'Unable to load wallet');
    setBalance(Number(payload.balance ?? 0));
  }, []);

  const verifyPurchase = useCallback(async (reference: string) => {
    setProcessing('verification');
    setStatus('Verifying your Paystack payment…');

    try {
      const verifyRes = await fetch('/api/coins/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || 'Unable to verify payment.');
      }

      await loadBalance();
      setStatus(`Payment confirmed. ${verifyData.balance} coins available.`);
      router.replace('/wallet');
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : 'Payment verification failed.');
    } finally {
      setProcessing(null);
    }
  }, [loadBalance, router]);

  useEffect(() => {
    let active = true;
    fetch('/api/coins/balance')
      .then(async (res) => {
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error || 'Unable to load wallet');
        if (active) setBalance(Number(payload.balance ?? 0));
      })
      .catch((error: unknown) => {
        if (active) {
          setStatus(error instanceof Error ? error.message : 'Unable to load wallet.');
        }
      });

    const reference = new URLSearchParams(window.location.search).get('reference');
    if (reference) {
      void Promise.resolve().then(() => verifyPurchase(reference));
    }

    return () => {
      active = false;
    };
  }, [verifyPurchase]);

  const handlePurchase = async (packKey: string) => {
    setProcessing(packKey);
    setStatus(null);

    try {
      const checkoutRes = await fetch('/api/coins/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packKey }),
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok) {
        throw new Error(checkoutData.error || 'Unable to start checkout.');
      }

      if (typeof checkoutData.authorizationUrl !== 'string') {
        throw new Error('Paystack did not return a checkout link.');
      }

      window.location.assign(checkoutData.authorizationUrl);
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : 'Purchase failed.');
    } finally {
      setProcessing(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#0B0F19] text-slate-100 p-4 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
          <Badge variant="purple" className="shadow-lg shadow-violet-500/10">
            <Sparkles className="h-3.5 w-3.5" /> StudyRush Credits
          </Badge>
        </div>

        <Card hoverable className="border-violet-500/30 bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-violet-950/60 p-5 shadow-2xl shadow-violet-900/10">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 text-white shadow-lg shadow-violet-600/30">
                <Coins className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Wallet</p>
                <p className="text-3xl font-black text-white">{balance} coins</p>
              </div>
            </div>
            <div className="text-right text-sm text-slate-400">
              <p>Free starter bonus</p>
              <p className="font-semibold text-violet-300">5 coins</p>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-3">
          {COIN_PACKAGES.map((pack) => (
            <Card
              key={pack.key}
              hoverable
              className="border-slate-800 bg-slate-900/70 p-4 transition-all duration-200 hover:border-violet-500/30"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-200">{pack.label}</p>
                <Badge variant="blue">{pack.coins} coins</Badge>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-2xl font-black text-white">₦{pack.priceNaira.toLocaleString()}</p>
                <p className="text-xs text-slate-400">Effective rate: ₦{pack.effectiveRate}/coin</p>
              </div>

              <Button
                variant="primary"
                size="md"
                className="mt-5 w-full shadow-violet-600/25"
                onClick={() => handlePurchase(pack.key)}
                disabled={processing === pack.key}
              >
                {processing === pack.key ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Processing…</>
                ) : (
                  <><Coins className="h-4 w-4" /> Buy {pack.coins} Coins</>
                )}
              </Button>
            </Card>
          ))}
        </div>

        {status && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {status}
          </div>
        )}
      </div>
    </main>
  );
}
