'use client';

import React, { useEffect, useRef, useState } from 'react';

interface QuestionTimerProps {
  /** Server-authoritative end timestamp (ISO string) */
  endsAt: string | null;
  /** Total duration of the question in seconds (default: 15) */
  totalSeconds?: number;
  /** Fires every second with seconds remaining */
  onTick?: (secondsLeft: number) => void;
}

/**
 * Circular SVG countdown timer driven by the server's `current_question_ends_at`.
 */
export const QuestionTimer: React.FC<QuestionTimerProps> = ({
  endsAt,
  totalSeconds = 15,
  onTick,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const rafRef = useRef<number | null>(null);
  const onTickRef = useRef(onTick);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  useEffect(() => {
    if (!endsAt) {
      return;
    }

    const endMs = new Date(endsAt).getTime();

    const tick = () => {
      const remaining = Math.max(0, Math.round((endMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      onTickRef.current?.(remaining);

      if (remaining > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [endsAt]);

  const displaySeconds = endsAt ? secondsLeft : totalSeconds;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, displaySeconds / totalSeconds));
  const dashOffset = circumference * (1 - progress);

  // Color transitions: violet → yellow → red
  const isUrgent = displaySeconds <= 5;
  const isWarning = displaySeconds <= 10 && displaySeconds > 5;

  const ringColor = isUrgent
    ? '#f87171' // red-400
    : isWarning
    ? '#facc15' // yellow-400
    : '#8b5cf6'; // violet-500

  const textColor = isUrgent
    ? 'text-red-400'
    : isWarning
    ? 'text-yellow-400'
    : 'text-violet-300';

  return (
    <div className={`relative inline-flex items-center justify-center ${isUrgent ? 'animate-pulse' : ''}`}>
      <svg width="112" height="112" viewBox="0 0 112 112" className="rotate-[-90deg]">
        <defs>
          <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6d28d9" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
        {/* Track */}
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="8"
        />
        {/* Progress ring */}
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.5s linear, stroke 0.3s ease' }}
        />
      </svg>
      {/* Centered number */}
      <div className="absolute inset-0 flex items-center justify-center rotate-0">
        <span className={`text-3xl font-black tabular-nums ${textColor}`}>
          {displaySeconds}
        </span>
      </div>
    </div>
  );
};
