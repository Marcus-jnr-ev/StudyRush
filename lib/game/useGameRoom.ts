'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { requireAuthenticatedUser } from '@/lib/supabase/auth';
import {
  Tournament,
  Player,
  PublicQuestion,
  PlayerAnswerRecord,
  GameState,
  LeaderboardEntry,
} from './types';
import {
  startTournamentAction,
  submitAnswerAction,
  advanceQuestionAction,
} from './actions';

export function useGameRoom(code: string) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<PublicQuestion | null>(null);
  const [playerAnswers, setPlayerAnswers] = useState<PlayerAnswerRecord[]>([]);
  const [myAnswer, setMyAnswer] = useState<PlayerAnswerRecord | null>(null);

  const [isRevealPhase, setIsRevealPhase] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(15);
  const [revealSecondsLeft, setRevealSecondsLeft] = useState<number>(5);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  const autoAdvanceFiredRef = useRef<boolean>(false);

  const fetchRoomData = useCallback(async () => {
    try {
      const user = await requireAuthenticatedUser();
      if (!user) {
        setError('Unable to initialize the user for this room.');
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const supabase = createClient();
      const upperCode = code.toUpperCase();

      // 1. Fetch Tournament
      const { data: tourneyData, error: tourneyErr } = await supabase
        .from('tournaments')
        .select('*')
        .eq('code', upperCode)
        .single();

      if (tourneyErr || !tourneyData) {
        setError('Tournament not found or room code is invalid.');
        setLoading(false);
        return;
      }

      const activeTournament = tourneyData as Tournament;
      setTournament(activeTournament);

      // 2. Fetch Players
      const { data: playersData } = await supabase
        .from('players')
        .select('*')
        .eq('tournament_id', activeTournament.id)
        .order('score', { ascending: false });

      const allPlayers = (playersData || []) as Player[];
      setPlayers(allPlayers);

      const me = allPlayers.find((p) => p.user_id === user.id) || null;
      setCurrentPlayer(me);

      // 3. Fetch Active Question (if active or completed)
      if (activeTournament.status === 'active' || activeTournament.status === 'completed') {
        const { data: qData } = await supabase
          .from('questions')
          .select('id, tournament_id, position, question_text, options')
          .eq('tournament_id', activeTournament.id)
          .eq('position', activeTournament.current_question_position)
          .single();

        if (qData) {
          const parsedOptions = Array.isArray(qData.options)
            ? qData.options
            : typeof qData.options === 'string'
            ? JSON.parse(qData.options)
            : ['-', '-', '-', '-'];

          setCurrentQuestion({
            id: qData.id,
            tournament_id: qData.tournament_id,
            position: qData.position,
            question_text: qData.question_text,
            options: [
              parsedOptions[0] || '',
              parsedOptions[1] || '',
              parsedOptions[2] || '',
              parsedOptions[3] || '',
            ],
          });

          // 4. Fetch Player Answers for this question
          const { data: answersData } = await supabase
            .from('player_answers')
            .select('*')
            .eq('question_id', qData.id);

          const answers = (answersData || []) as PlayerAnswerRecord[];
          setPlayerAnswers(answers);

          if (me) {
            const mine = answers.find((a) => a.player_id === me.id) || null;
            setMyAnswer(mine);
          }
        }
      }

      setLoading(false);
    } catch (err: unknown) {
      console.error('Error fetching room data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load tournament room.');
      setLoading(false);
    }
  }, [code]);

  // Initial load
  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRoomData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchRoomData]);

  // Realtime Subscription
  useEffect(() => {
    if (!tournament?.id) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`room:${tournament.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tournaments',
          filter: `id=eq.${tournament.id}`,
        },
        () => {
          void fetchRoomData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'players',
          filter: `tournament_id=eq.${tournament.id}`,
        },
        () => {
          void fetchRoomData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'player_answers',
          filter: `tournament_id=eq.${tournament.id}`,
        },
        () => {
          void fetchRoomData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournament?.id, fetchRoomData]);

  // Countdown Timers & Game State Machine
  useEffect(() => {
    if (!tournament || tournament.status !== 'active' || !tournament.current_question_ends_at) {
      return;
    }

    const endsAtMs = new Date(tournament.current_question_ends_at).getTime();

    const interval = setInterval(() => {
      const nowMs = Date.now();
      const diffSec = Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
      setSecondsLeft(diffSec);

      if (diffSec > 0) {
        setIsRevealPhase(false);
        setRevealSecondsLeft(5);
        autoAdvanceFiredRef.current = false;
      } else {
        setIsRevealPhase(true);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [tournament]);

  const gameState: GameState = !tournament || tournament.status === 'lobby'
    ? 'lobby'
    : tournament.status === 'completed'
    ? 'completed'
    : isRevealPhase
    ? 'question_reveal'
    : 'active_question';

  // Reveal Countdown & Automatic Host Advance
  useEffect(() => {
    if (gameState !== 'question_reveal') return;

    const revealInterval = setInterval(() => {
      setRevealSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next === 0 && currentPlayer?.is_host && tournament && !autoAdvanceFiredRef.current) {
          autoAdvanceFiredRef.current = true;
          advanceQuestionAction(tournament.id).catch((err) => {
            console.error('Auto-advance failed:', err);
          });
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(revealInterval);
  }, [gameState, currentPlayer?.is_host, tournament]);

  // Actions
  const handleStartGame = async () => {
    if (!tournament) return;
    try {
      await startTournamentAction(tournament.id);
      await fetchRoomData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to start game.');
    }
  };

  const handleSubmitAnswer = async (optionIndex: number) => {
    if (!tournament || !currentQuestion || submittingAnswer || myAnswer) return;

    try {
      setSubmittingAnswer(true);
      await submitAnswerAction(tournament.id, currentQuestion.id, optionIndex);
      await fetchRoomData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to submit answer.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  // Construct Leaderboard
  const leaderboard: LeaderboardEntry[] = players.map((p) => {
    const ans = playerAnswers.find((a) => a.player_id === p.id);
    return {
      playerId: p.id,
      nickname: p.nickname,
      score: p.score,
      isHost: p.is_host,
      lastRoundPoints: ans ? ans.points_awarded : 0,
      isCorrect: ans ? ans.is_correct : null,
    };
  }).sort((a, b) => b.score - a.score);

  return {
    loading,
    error,
    userId,
    tournament,
    players,
    currentPlayer,
    currentQuestion,
    myAnswer,
    gameState,
    secondsLeft,
    revealSecondsLeft,
    submittingAnswer,
    leaderboard,
    handleStartGame,
    handleSubmitAnswer,
    refetchRoomData: fetchRoomData,
  };
}
