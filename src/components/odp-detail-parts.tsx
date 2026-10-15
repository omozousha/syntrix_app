import type { ReactNode } from 'react';
import { AppSectionHeading, cx } from './ui/app-ui';

export function valueOf(value?: string | number | null, fallback = '-') {
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
}

export function InfoTile({ label, value, className }: { label: string; value?: string | number | null; className?: string }) {
  return (
    <div className={cx('rounded-xl border border-border/60 bg-card p-3 shadow-2xs glass-inset', className)}>
      <p className="app-label">{label}</p>
      <p className="mt-1 break-words font-mono tabular-nums text-xs font-semibold text-foreground">{valueOf(value)}</p>
    </div>
  );
}

export function DetailSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <AppSectionHeading title={title} description={description} className="px-1" />
      {children}
    </section>
  );
}
