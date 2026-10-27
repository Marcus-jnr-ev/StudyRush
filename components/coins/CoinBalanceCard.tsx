import Link from 'next/link';
import { Coins, Plus, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { COIN_PACKAGES } from '@/lib/coins/config';

export function CoinBalanceCard({ balance = 5 }: { balance?: number }) {
  return (
    <Card hoverable className="border-violet-500/30 bg-slate-900/70 p-4 shadow-xl shadow-violet-900/10">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 text-white shadow-lg shadow-violet-600/30">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Wallet</p>
            <p className="text-lg font-black text-white">{balance} coins</p>
          </div>
        </div>
        <Badge variant="purple" className="hidden sm:inline-flex">
          <Sparkles className="h-3 w-3" /> Free 5
        </Badge>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {COIN_PACKAGES.map((pack) => (
          <div
            key={pack.key}
            className="rounded-xl border border-slate-700/80 bg-gradient-to-b from-slate-950/70 to-slate-900/80 p-2.5 transition-all duration-200 hover:border-violet-500/40 hover:bg-slate-900"
          >
            <p className="text-[11px] text-slate-400">{pack.label}</p>
            <p className="mt-1 text-base font-bold text-white">{pack.coins} coins</p>
            <p className="text-[11px] text-violet-300">₦{pack.priceNaira.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <Link href="/wallet" className="mt-4 block">
        <Button variant="primary" size="sm" className="w-full shadow-violet-600/25">
          <Plus className="h-4 w-4" /> Buy Coins
        </Button>
      </Link>
    </Card>
  );
}
