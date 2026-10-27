import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hoverable?: boolean;
}

export const Card = ({ children, className, hoverable = false, ...props }: CardProps) => {
  return (
    <div
      className={twMerge(
        clsx(
          'rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6 text-zinc-100 shadow-2xl shadow-black/20 backdrop-blur-xl',
          hoverable && 'transition-all duration-200 hover:border-indigo-500/30 hover:bg-zinc-900/90 hover:shadow-indigo-950/10 cursor-pointer',
          className
        )
      )}
      {...props}
    >
      {children}
    </div>
  );
};
