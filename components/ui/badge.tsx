import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: 'purple' | 'blue' | 'emerald' | 'amber';
}

export const Badge = ({ children, variant = 'purple', className, ...props }: BadgeProps) => {
  const variants = {
    purple: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
    blue: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
    emerald: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    amber: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border backdrop-blur-md',
          variants[variant],
          className
        )
      )}
      {...props}
    >
      {children}
    </span>
  );
};
