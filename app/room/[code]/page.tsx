'use client';

import React, { use, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react';
import { persistRoomSession } from '@/lib/game/session';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useGameRoom } from '@/lib/game/useGameRoom';
import { LobbyView } from '@/components/game/LobbyView';
import { QuestionView } from '@/components/game/QuestionView';
import { RevealView } from '@/components/game/RevealView';
import { FinalView } from '@/components/game/FinalView';

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const { code } = use(params);
  const room = useGameRoom(code);

  useEffect(() => {
    if (room.tournament?.id && room.currentPlayer?.id) {
      persistRoomSession(room.tournament.id, room.currentPlayer.id);
    }
  }, [room.tournament?.id, room.currentPlayer?.id]);

  if (room.loading) {
    return (
      <main className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
          <p className="text-sm font-semibold text-slate-300">
            Connecting to StudyRush Room <span className="font-mono text-violet-300">{code.toUpperCase()}</span>...
          </p>
        </div>
      </main>
    );
  }

  if (room.error || !room.tournament) {
    return (
      <main className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>

          <Card className="text-center space-y-4 border-rose-500/40 bg-rose-950/10">
            <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
            <h1 className="text-xl font-bold text-white">Room Access Error</h1>
            <p className="text-xs text-slate-400">
              {room.error || 'Unable to join or locate tournament room.'}
            </p>
            <Link href="/join" className="block pt-2">
              <Button variant="secondary" size="md" className="w-full">
                Try Another Code
              </Button>
            </Link>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col justify-between p-4 sm:p-6">
      {/* Background ambient gradient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-violet-600/15 via-indigo-600/10 to-blue-500/10 blur-[120px] pointer-events-none -z-10" />

      {/* Header Bar */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between py-2 border-b border-slate-800/60 pb-3 mb-4">
        <Link href="/" className="text-base font-black tracking-tight text-white flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
          StudyRush
        </Link>

        <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
          <span>Room:</span>
          <span className="font-bold text-violet-300 font-mono tracking-wider">{room.tournament.code}</span>
        </div>
      </header>

      {/* View Dispatcher */}
      <div className="flex-1 flex flex-col justify-center py-2">
        {room.gameState === 'lobby' && (
          <LobbyView
            tournament={room.tournament}
            players={room.players}
            currentPlayer={room.currentPlayer}
            onStartGame={room.handleStartGame}
          />
        )}

        {room.gameState === 'active_question' && room.currentQuestion && (
          <QuestionView
            question={room.currentQuestion}
            endsAt={room.tournament.current_question_ends_at}
            secondsLeft={room.secondsLeft}
            myAnswer={room.myAnswer}
            submittingAnswer={room.submittingAnswer}
            onSubmitAnswer={room.handleSubmitAnswer}
          />
        )}

        {room.gameState === 'question_reveal' && room.currentQuestion && (
          <RevealView
            question={room.currentQuestion}
            myAnswer={room.myAnswer}
            leaderboard={room.leaderboard}
            revealSecondsLeft={room.revealSecondsLeft}
          />
        )}

        {room.gameState === 'completed' && (
          <FinalView
            leaderboard={room.leaderboard}
            tournamentName={room.tournament.name}
          />
        )}
      </div>

      {/* Footer */}
      <footer className="w-full max-w-md mx-auto text-center py-3 text-[11px] text-slate-500 border-t border-slate-800/40 mt-4">
        {room.currentPlayer ? (
          <span>Playing as <strong className="text-slate-300">{room.currentPlayer.nickname}</strong></span>
        ) : (
          <span>Connecting to session...</span>
        )}
      </footer>
    </main>
  );
}
