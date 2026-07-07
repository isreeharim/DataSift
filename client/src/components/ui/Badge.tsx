import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Tone = 'default' | 'brand' | 'success' | 'danger' | 'warning' | 'muted';

const tones: Record<Tone, string> = {
  default: 'bg-surface-2 text-fg border-border',
  brand: 'bg-brand/15 text-brand border-brand/30',
  success: 'bg-success/15 text-success border-success/30',
  danger: 'bg-danger/15 text-danger border-danger/30',
  warning: 'bg-warning/15 text-warning border-warning/30',
  muted: 'bg-surface-2 text-muted border-border',
};

export function Badge({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
