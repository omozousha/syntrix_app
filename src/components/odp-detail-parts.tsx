import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cx } from './ui/app-ui';

export function valueOf(value?: string | number | null, fallback = '-') {
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
}

export function InfoTile({ label, value, className }: { label: string; value?: string | number | null; className?: string }) {
  return (
    <div className={cx('min-w-0 rounded-[var(--app-radius-control)] border border-border/60 bg-card p-3 shadow-2xs', className)}>
      <p className="app-label">{label}</p>
      <p className="mt-1 break-words [overflow-wrap:anywhere] font-mono tabular-nums text-xs font-semibold text-foreground">{valueOf(value)}</p>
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
  const [open, setOpen] = useState(false);
  return (
    <section className="app-surface rounded-[var(--app-radius-card)] p-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--app-radius-control)] py-1 text-start focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0">
          <span className="app-title block truncate text-base font-bold sm:text-lg">{title}</span>
          {description ? <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{description}</span> : null}
        </span>
        <ChevronDown
          className={`size-5 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open ? <div className="mt-3">{children}</div> : null}
    </section>
  );
}
