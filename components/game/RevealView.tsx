'use client';

import React from 'react';
import { CheckCircle2, XCircle, Trophy, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PublicQuestion, PlayerAnswerRecord, LeaderboardEntry } from '@/lib/game/types';

interface RevealViewProps {
  question: PublicQuestion;
  myAnswer: PlayerAnswerRecord | null;
  leaderboard: LeaderboardEntry[];
  revealSecondsLeft: number;
}

export const RevealView: React.FC<RevealViewProps> = ({
  question,
  myAnswer,
  leaderboard,
  revealSecondsLeft,
}) => {
  const isCorrect = myAnswer?.is_correct ?? false;
  const answered = myAnswer !== null;

  return (
    <div className="w-full max-w-md mx-auto space-y-6 animate-fade-in">
      {/* Result Status Banner */}
      <Card
        className={`text-center space-y-3 ${
          isCorrect
            ? 'border-emerald-500/50 bg-emerald-950/20 glow-purple'
            : 'border-rose-500/50 bg-rose-950/20'
        }`}
      >
        <div className="flex justify-center">
          {isCorrect ? (
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            </div>
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center">
              <XCircle className="w-8 h-8 text-rose-400" />
            </div>
          )}
        </div>

        <div>
          <h2 className="text-2xl font-black tracking-tight text-white">
            {isCorrect ? 'Correct!' : answered ? 'Incorrect' : 'Time Expired!'}
          </h2>
          <p className="text-sm font-bold mt-1">
            {isCorrect ? (
              <span className="text-emerald-400">+100 Points</span>
            ) : (
              <span className="text-slate-400">+0 Points</span>
            )}
          </p>
        </div>

        <div className="pt-2 text-xs text-slate-400">
          Next question starting in <span className="font-bold text-violet-300 font-mono">{revealSecondsLeft}s</span>...
        </div>
      </Card>

      {/* Round Leaderboard */}
      <Card className="space-y-4 border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-white">Round Leaderboard</h3>
          </div>
          <Badge variant="purple">
            <Sparkles className="w-3 h-3" /> Question {question.position}
          </Badge>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {leaderboard.map((entry, rank) => {
            return (
              <div
                key={entry.playerId}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <span className={`font-mono font-bold text-xs w-5 text-center ${
                    rank === 0 ? 'text-amber-400' : rank === 1 ? 'text-slate-300' : rank === 2 ? 'text-amber-600' : 'text-slate-500'
                  }`}>
                    #{rank + 1}
                  </span>
                  <span className="font-semibold text-sm text-slate-200">
                    {entry.nickname}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {entry.isCorrect !== null && (
                    <span className={`text-xs font-semibold ${entry.isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {entry.isCorrect ? '+100' : '+0'}
                    </span>
                  )}
                  <span className="font-bold text-sm font-mono text-violet-300">
                    {entry.score} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
