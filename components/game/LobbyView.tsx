'use client';

import React, { useState } from 'react';
import { Copy, Check, Crown, Users, Play, ShieldAlert, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tournament, Player } from '@/lib/game/types';

interface LobbyViewProps {
  tournament: Tournament;
  players: Player[];
  currentPlayer: Player | null;
  onStartGame: () => Promise<void>;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  tournament,
  players,
  currentPlayer,
  onStartGame,
}) => {
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);

  const isHost = currentPlayer?.is_host ?? false;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(tournament.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStart = async () => {
    setStarting(true);
    try {
      await onStartGame();
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6 animate-fade-in">
      {/* Tournament Info & Code Card */}
      <Card className="text-center space-y-4 border-violet-500/30 glow-purple">
        <Badge variant="purple" className="mx-auto">
          <Sparkles className="w-3.5 h-3.5" /> Lobby — Waiting Room
        </Badge>
        
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {tournament.name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Share room code with up to 10 friends
          </p>
        </div>

        {/* Room Code Display */}
        <div className="bg-slate-900/90 border border-violet-500/40 rounded-2xl p-4 flex flex-col items-center space-y-2">
          <span className="text-xs text-slate-400 uppercase tracking-widest font-semibold">
            Room Code
          </span>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-black tracking-widest text-violet-300 font-mono">
              {tournament.code}
            </span>
            <button
              onClick={handleCopyCode}
              className="p-2.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/40 transition-colors"
              title="Copy Room Code"
            >
              {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
          {copied && <span className="text-xs text-emerald-400 font-medium">Copied to clipboard!</span>}
        </div>
      </Card>

      {/* Players List Card */}
      <Card className="space-y-4 border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Players</h2>
          </div>
          <Badge variant="blue">
            {players.length} / 10 Joined
          </Badge>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {players.map((p) => {
            const isMe = p.user_id === currentPlayer?.user_id;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  isMe
                    ? 'bg-violet-950/40 border-violet-500/50 text-white'
                    : 'bg-slate-900/50 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-700 to-slate-800 flex items-center justify-center font-bold text-xs text-slate-200">
                    {p.nickname.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="font-semibold text-sm">
                    {p.nickname} {isMe && <span className="text-xs text-violet-400 font-normal">(You)</span>}
                  </span>
                </div>

                {p.is_host && (
                  <Badge variant="amber" className="gap-1">
                    <Crown className="w-3 h-3 text-amber-400" /> Host
                  </Badge>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Host Controls / Waiting State */}
      <div className="pt-2">
        {isHost ? (
          <Button
            variant="primary"
            size="lg"
            className="w-full text-base py-3.5 group"
            onClick={handleStart}
            disabled={starting}
          >
            <Play className="w-5 h-5 fill-white group-hover:scale-110 transition-transform" />
            {starting ? 'Starting Tournament...' : 'Start Tournament'}
          </Button>
        ) : (
          <Card className="text-center py-4 border-slate-800/80 bg-slate-900/30">
            <div className="flex items-center justify-center gap-2 text-slate-400 text-sm">
              <ShieldAlert className="w-4 h-4 text-amber-400 animate-pulse" />
              Waiting for host to start the game...
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
