'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Users, LogIn, AlertTriangle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { tournamentEngine } from '@/lib/game/engine';
import { persistRoomSession } from '@/lib/game/session';

export default function JoinTournamentPage() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedCode = roomCode.trim().toUpperCase();
    const trimmedNickname = nickname.trim();

    if (!trimmedCode || trimmedCode.length !== 6) {
      setError('Room code must be exactly 6 characters.');
      return;
    }

    if (!trimmedNickname || trimmedNickname.length < 1 || trimmedNickname.length > 25) {
      setError('Nickname must be between 1 and 25 characters.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await tournamentEngine.joinTournament(trimmedCode, trimmedNickname);
      persistRoomSession(res.tournamentId, res.playerId);
      router.push(`/room/${res.code}`);
    } catch (err: unknown) {
      console.error('Join tournament error:', err);
      setError(err instanceof Error ? err.message : 'Failed to join tournament. Please verify the room code.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0b1a] text-slate-100 flex flex-col items-center justify-center p-4">
      {/* Background ambient gradient glow */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-gradient-to-tr from-blue-600/20 via-indigo-600/15 to-violet-500/10 blur-[120px] pointer-events-none -z-10" />

      <div className="w-full max-w-md space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" /> Back to Dashboard
        </Link>

        <Card className="space-y-6 border-blue-500/30 glow-blue">
          <div className="text-center space-y-2">
              <Badge variant="blue" className="mx-auto">
              <Users className="w-3.5 h-3.5" /> Join a Game
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Join Tournament
            </h1>
            <p className="text-xs text-slate-400">
              Enter your room code and nickname to join the live lobby
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Room Code"
              placeholder="e.g. RUSH01"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={6}
              className="uppercase tracking-widest font-mono text-lg font-bold"
              required
            />

            <Input
              label="Your Nickname"
              placeholder="e.g. Sam"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={25}
              required
            />

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <p className="text-xs text-rose-400">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full py-3.5 font-bold"
              disabled={submitting}
            >
              {submitting ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Joining Room…</>
              ) : (
                <><LogIn className="w-4 h-4" /> Join Tournament</>
              )}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
