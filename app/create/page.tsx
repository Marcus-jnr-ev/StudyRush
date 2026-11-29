'use client';

import React, { useState, ChangeEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Sparkles, Trophy, Upload, RefreshCw,
  CheckCircle2, AlertTriangle, Loader2, FileText
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { createTournamentShellAction } from '@/lib/game/actions';
import { persistRoomSession } from '@/lib/game/session';

type Step = 'form' | 'upload' | 'generate' | 'ready' | 'error';

export default function CreateTournamentPage() {
  const router = useRouter();

  // Form fields
  const [hostNickname, setHostNickname] = useState('');
  const [tournamentName, setTournamentName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Stage flow state
  const [tournamentId, setTournamentId] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('form');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [failureStage, setFailureStage] = useState<'upload' | 'generation'>('upload');
  const [retrying, setRetrying] = useState(false);

  // ---------- 1️⃣ Create tournament shell ----------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nickname = hostNickname.trim();
    const name = tournamentName.trim();
    if (!nickname || nickname.length < 1 || nickname.length > 25) {
      setError('Host nickname must be between 1 and 25 characters.');
      return;
    }
    if (!name || name.length < 1 || name.length > 100) {
      setError('Tournament name must be between 1 and 100 characters.');
      return;
    }
    try {
      setSubmitting(true);
      const shell = await createTournamentShellAction(name, nickname);
      setTournamentId(shell.tournamentId);
      setRoomCode(shell.code);
      persistRoomSession(shell.tournamentId, shell.playerId);
      setStep('upload');
    } catch (err: unknown) {
      console.error('Create tournament error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create tournament.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- 2️⃣ PDF upload + 3️⃣ Generation ----------
  const uploadAndGenerate = async (file: File) => {
    if (!tournamentId) {
      setError('Tournament not initialized.');
      return;
    }

    setError(null);
    setFailureStage('upload');
    setUploadedFileName(file.name);

    try {
      // a) Get signed upload URL
      const signedRes = await fetch('/api/get-signed-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournamentId, fileName: file.name, fileSize: file.size }),
      });
      const signedData = await signedRes.json();
      if (!signedRes.ok) throw new Error(signedData.error || 'Failed to obtain signed URL');

      // b) Direct upload to Supabase Storage
      const uploadRes = await fetch(signedData.signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/pdf' },
        body: file,
      });
      if (!uploadRes.ok) throw new Error('Upload failed. Please try again.');

      // c) Trigger Gemini generation
      setStep('generate');
      setGenerationStatus('Analyzing your study material…');
      await runGeneration();
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Error during upload. Please try again.');
      setFailureStage('upload');
      setStep('error');
    }
  };

  const runGeneration = async () => {
    if (!tournamentId) return;
    try {
      setGenerationStatus('Generating questions with AI…');
      const genRes = await fetch('/api/start-generation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournamentId }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.error || 'Generation failed');
      setGenerationStatus('Questions ready!');
      setStep('ready');
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'AI generation failed. You can retry.');
      setFailureStage('generation');
      setStep('error');
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Only PDF files are allowed.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('File size must be under 15 MB.');
      return;
    }
    await uploadAndGenerate(file);
  };

  const handleRetry = async () => {
    setRetrying(true);
    setError(null);
    setFailureStage('generation');
    setStep('generate');
    await runGeneration();
    setRetrying(false);
  };

  // ---------- UI sections ----------
  const renderForm = () => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Your Nickname"
        placeholder="e.g. Alex"
        value={hostNickname}
        onChange={(e) => setHostNickname(e.target.value)}
        maxLength={25}
        required
      />
      <Input
        label="Tournament Name"
        placeholder="e.g. Biology Quiz Rush"
        value={tournamentName}
        onChange={(e) => setTournamentName(e.target.value)}
        maxLength={100}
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
        className="w-full"
        disabled={submitting}
      >
        {submitting ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Creating Room…</>
        ) : (
          <><Trophy className="w-4 h-4" /> Create Tournament Room</>
        )}
      </Button>
    </form>
  );

  const renderUpload = () => (
    <div className="space-y-5 text-center">
      <div className="p-6 rounded-2xl border-2 border-dashed border-violet-500/30 hover:border-violet-500/60 transition-colors bg-violet-500/5">
        <Upload className="w-8 h-8 text-violet-400 mx-auto mb-3" />
        <p className="text-sm text-slate-300 mb-1">Upload your study material PDF</p>
        <p className="text-xs text-slate-500 mb-4">Max 15 MB · PDF only</p>
        <label className="cursor-pointer">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 text-sm font-medium transition-colors border border-violet-500/30">
            <Upload className="w-4 h-4" /> Choose PDF
          </span>
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <p className="text-xs text-rose-400">{error}</p>
        </div>
      )}
    </div>
  );

  const renderGeneration = () => (
    <div className="space-y-6 text-center py-4">
      <div className="relative mx-auto w-16 h-16">
        <div className="absolute inset-0 rounded-full bg-violet-600/20 animate-ping" />
        <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-violet-600/30 border border-violet-500/40">
          <Sparkles className="w-7 h-7 text-violet-300 animate-spin-slow" />
        </div>
      </div>
      {uploadedFileName && (
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <FileText className="w-3.5 h-3.5" />
          <span className="truncate max-w-[200px]">{uploadedFileName}</span>
        </div>
      )}
      <div>
        <p className="text-sm font-medium text-slate-200">{generationStatus}</p>
        <p className="text-xs text-slate-500 mt-1">This may take 15–30 seconds</p>
      </div>
      <div className="flex gap-1.5 justify-center">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-violet-500"
            style={{ animation: `bounce-subtle 1.2s ease-in-out ${i * 0.2}s infinite` }}
          />
        ))}
      </div>
    </div>
  );

  const renderError = () => (
    <div className="space-y-4 text-center py-2">
      <div className="flex items-center justify-center w-14 h-14 rounded-full bg-rose-500/15 border border-rose-500/30 mx-auto">
        <AlertTriangle className="w-6 h-6 text-rose-400" />
      </div>
      <div>
        <p className="text-sm font-semibold text-rose-300 mb-1">
          {failureStage === 'upload' ? 'Upload Failed' : 'Generation Failed'}
        </p>
        <p className="text-xs text-slate-400">{error}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Button
          variant="primary"
          size="md"
          onClick={handleRetry}
          disabled={retrying}
          className="w-full"
        >
          {retrying ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Retrying…</>
          ) : (
            <><RefreshCw className="w-4 h-4" /> Retry Generation</>
          )}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => { setStep('upload'); setError(null); }}
          className="w-full text-slate-400"
        >
          Upload a different PDF
        </Button>
      </div>
    </div>
  );

  const renderReady = () => (
    <div className="space-y-5 text-center py-2">
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 mx-auto glow-emerald">
        <CheckCircle2 className="w-8 h-8 text-emerald-400" />
      </div>
      <div>
        <p className="text-lg font-bold text-emerald-300">Questions Ready! 🎉</p>
        <p className="text-xs text-slate-400 mt-1">
          Your tournament is set up and waiting for players
        </p>
      </div>
      {roomCode && (
        <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
          <p className="text-xs text-slate-500 mb-1">Room Code</p>
          <p className="text-2xl font-bold tracking-[0.15em] text-white">{roomCode}</p>
        </div>
      )}
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        onClick={() => router.push(`/room/${roomCode}`)}
      >
        <Trophy className="w-4 h-4" /> Enter Lobby
      </Button>
    </div>
  );

  const stepTitles: Record<Step, string> = {
    form: 'Create Tournament',
    upload: 'Upload Study Material',
    generate: 'Generating Questions',
    ready: 'Ready to Play!',
    error: 'Something Went Wrong',
  };

  const stepDescriptions: Record<Step, string> = {
    form: 'Host a live multiplayer quiz — upload your study material PDF',
    upload: 'We\'ll use AI to generate quiz questions from your PDF',
    generate: 'Our AI is reading your study material…',
    ready: 'Share the room code with your friends!',
    error: 'Don\'t worry, you can retry without losing your room',
  };

  return (
    <main className="min-h-screen bg-[#0a0b1a] text-slate-100 flex flex-col items-center justify-center p-4">
      {/* Background glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-gradient-to-br from-violet-600/15 via-indigo-600/10 to-purple-500/8 blur-[140px] pointer-events-none -z-10" />

      <div className="w-full max-w-md space-y-6 animate-fade-in">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to Dashboard
        </Link>

        <Card className="space-y-6 border-violet-500/20 glow-purple">
          {/* Header */}
          <div className="text-center space-y-2">
            <Badge variant="purple" className="mx-auto">
              <Sparkles className="w-3.5 h-3.5" /> AI-Powered Quiz
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {stepTitles[step]}
            </h1>
            <p className="text-xs text-slate-400">{stepDescriptions[step]}</p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-1 px-2">
            {(['form', 'upload', 'generate', 'ready'] as const).map((s, i) => {
              const stepIndex = ['form', 'upload', 'generate', 'ready', 'error'].indexOf(step);
              const thisIndex = i;
              const isDone = stepIndex > thisIndex;
              const isActive = stepIndex === thisIndex || (step === 'error' && thisIndex === 2);
              return (
                <React.Fragment key={s}>
                  <div
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      isDone
                        ? 'bg-emerald-400'
                        : isActive
                        ? 'bg-violet-400 scale-125'
                        : 'bg-slate-700'
                    }`}
                  />
                  {i < 3 && (
                    <div
                      className={`flex-1 h-px transition-all duration-300 ${
                        isDone ? 'bg-emerald-400/50' : 'bg-slate-700'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Step content */}
          {step === 'form' && renderForm()}
          {step === 'upload' && renderUpload()}
          {step === 'generate' && renderGeneration()}
          {step === 'error' && renderError()}
          {step === 'ready' && renderReady()}
        </Card>
      </div>
    </main>
  );
}
