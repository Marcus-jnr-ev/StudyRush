'use client';

import React from 'react';
import { CheckCircle2, Lock, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QuestionTimer } from '@/components/game/QuestionTimer';
import { PublicQuestion, PlayerAnswerRecord } from '@/lib/game/types';

interface QuestionViewProps {
  question: PublicQuestion;
  endsAt: string | null;
  secondsLeft: number;
  myAnswer: PlayerAnswerRecord | null;
  submittingAnswer: boolean;
  onSubmitAnswer: (optionIndex: number) => Promise<void>;
}

export const QuestionView: React.FC<QuestionViewProps> = ({
  question,
  endsAt,
  secondsLeft,
  myAnswer,
  submittingAnswer,
  onSubmitAnswer,
}) => {
  const optionLabels = ['A', 'B', 'C', 'D'];
  const optionColors = [
    { bg: 'from-indigo-600/20 to-indigo-700/20', border: 'border-indigo-500/40', hover: 'hover:border-indigo-400/70', badge: 'bg-indigo-500' },
    { bg: 'from-violet-600/20 to-violet-700/20', border: 'border-violet-500/40', hover: 'hover:border-violet-400/70', badge: 'bg-violet-500' },
    { bg: 'from-purple-600/20 to-purple-700/20', border: 'border-purple-500/40', hover: 'hover:border-purple-400/70', badge: 'bg-purple-500' },
    { bg: 'from-blue-600/20 to-blue-700/20', border: 'border-blue-500/40', hover: 'hover:border-blue-400/70', badge: 'bg-blue-500' },
  ];

  const hasAnswered = myAnswer !== null;
  const isUrgent = secondsLeft <= 5 && secondsLeft > 0;

  return (
    <div className="w-full max-w-md mx-auto space-y-5 animate-fade-in">
      {/* Question Header & Timer */}
      <Card className="space-y-4 border-violet-500/30 glow-purple">
        <div className="flex items-center justify-between">
          <Badge variant="purple">
            Question {question.position} of 10
          </Badge>
          {hasAnswered && (
            <Badge variant="purple" className="gap-1 text-emerald-300 border-emerald-500/40 bg-emerald-500/10">
              <CheckCircle2 className="w-3 h-3" /> Answered
            </Badge>
          )}
        </div>

        {/* Circular Timer + Question */}
        <div className="flex items-center gap-4">
          <div className="shrink-0">
            <QuestionTimer
              endsAt={endsAt}
              totalSeconds={15}
              onTick={() => {}}
            />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white leading-snug flex-1">
            {question.question_text}
          </h2>
        </div>

        {/* Linear progress bar */}
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-linear ${
              isUrgent
                ? 'bg-gradient-to-r from-red-500 to-red-400'
                : secondsLeft <= 10
                ? 'bg-gradient-to-r from-yellow-500 to-amber-400'
                : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500'
            }`}
            style={{ width: `${Math.max(0, (secondsLeft / 15) * 100)}%` }}
          />
        </div>
      </Card>

      {/* Answer Options Grid */}
      <div className="grid grid-cols-1 gap-3">
        {question.options.map((optionText, idx) => {
          const isSelected = myAnswer?.selected_option_index === idx;
          const colors = optionColors[idx];

          return (
            <button
              key={idx}
              disabled={hasAnswered || submittingAnswer || secondsLeft === 0}
              onClick={() => onSubmitAnswer(idx)}
              aria-label={`Select option ${optionLabels[idx]}: ${optionText}`}
              className={`w-full p-4 rounded-2xl border text-left flex items-start gap-3 transition-all duration-200 ${
                isSelected
                  ? `bg-gradient-to-r ${colors.bg} ${colors.border} ring-2 ring-violet-400/40 text-white shadow-lg`
                  : hasAnswered || secondsLeft === 0
                  ? 'bg-slate-900/30 border-slate-800/60 text-slate-500 cursor-not-allowed opacity-50'
                  : `bg-slate-900/70 hover:bg-gradient-to-r hover:${colors.bg} ${colors.border} ${colors.hover} text-slate-100 cursor-pointer hover:scale-[1.01] active:scale-[0.99] ${isUrgent ? 'animate-pulse' : ''}`
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 text-white ${
                  isSelected ? colors.badge : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {optionLabels[idx]}
              </div>

              <div className="flex-1 pt-1 font-semibold text-sm sm:text-base leading-snug">
                {optionText}
              </div>

              {isSelected && (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 self-center" />
              )}
            </button>
          );
        })}
      </div>

      {/* Answer Locked Notification */}
      {hasAnswered && (
        <Card className="text-center py-3 border-emerald-500/20 bg-emerald-950/20">
          <div className="flex items-center justify-center gap-2 text-emerald-300 text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            Answer locked — waiting for round to end
            <Zap className="w-3 h-3 text-violet-400" />
          </div>
        </Card>
      )}
    </div>
  );
};
