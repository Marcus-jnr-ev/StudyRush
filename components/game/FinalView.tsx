'use client';

import React from 'react';
import Link from 'next/link';
import { Crown, Trophy, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LeaderboardEntry } from '@/lib/game/types';

interface FinalViewProps {
  leaderboard: LeaderboardEntry[];
  tournamentName: string;
}

export const FinalView: React.FC<FinalViewProps> = ({
  leaderboard,
  tournamentName,
}) => {
  const winner = leaderboard[0] || null;

  return (
    <div className="w-full max-w-md mx-auto space-y-6 animate-fade-in">
      {/* Winner Podium Banner */}
      <Card className="text-center space-y-4 border-amber-500/50 bg-gradient-to-b from-amber-950/30 via-slate-900/90 to-slate-950 glow-purple">
        <Badge variant="amber" className="mx-auto gap-1">
          <Crown className="w-4 h-4 text-amber-400" /> Winner Announced!
        </Badge>

        <div className="py-2">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-300 mx-auto flex items-center justify-center shadow-lg shadow-amber-500/30 mb-3">
            <Trophy className="w-10 h-10 text-slate-950" />
          </div>

          <h1 className="text-3xl font-black text-white tracking-tight">
            {winner?.nickname || 'Game Over!'}
          </h1>
          <p className="text-sm font-bold text-amber-400 font-mono mt-1">
            {winner?.score || 0} Total Points
          </p>
        </div>

        <p className="text-xs text-slate-400">
          Tournament <span className="font-semibold text-slate-200">&ldquo;{tournamentName}&rdquo;</span> Completed!
        </p>
      </Card>

      {/* Final Leaderboard List */}
      <Card className="space-y-4 border-slate-800">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Trophy className="w-4 h-4 text-indigo-400" /> Final Standings
        </h2>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {leaderboard.map((entry, rank) => {
            const isWinner = rank === 0;

            return (
              <div
                key={entry.playerId}
                className={`flex items-center justify-between p-3.5 rounded-xl border ${
                  isWinner
                    ? 'bg-amber-950/30 border-amber-500/50 text-white'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                    rank === 0
                      ? 'bg-amber-500 text-slate-950'
                      : rank === 1
                      ? 'bg-slate-300 text-slate-950'
                      : rank === 2
                      ? 'bg-amber-700 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    #{rank + 1}
                  </div>
                  <span className="font-semibold text-sm">
                    {entry.nickname}
                  </span>
                </div>

                <span className="font-bold text-sm font-mono text-violet-300">
                  {entry.score} pts
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Return to Home CTA */}
      <div className="pt-2">
        <Link href="/" className="w-full block">
          <Button variant="primary" size="lg" className="w-full">
            Play Another Game
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
};
