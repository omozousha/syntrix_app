import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, X } from 'lucide-react';
import { useLocale } from '../../lib/locale';

type Tone = 'primary' | 'secondary' | 'danger' | 'ghost';
type AccentTone = 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export function AppCard({
  children,
  className,
  as: Component = 'section',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
}) {
  return (
    <Component className={cx('app-surface rounded-[var(--app-radius-card)] p-4 sm:p-5', className)}>
      {children}
    </Component>
  );
}

export function AppIconTile({
  children,
  tone = 'blue',
  size = 'md',
  className,
}: {
  children: ReactNode;
  tone?: AccentTone;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const toneClass: Record<AccentTone, string> = {
    blue: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    slate: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  };
  const sizeClass = {
    sm: 'h-8 w-8 rounded-xl',
    md: 'h-10 w-10 rounded-xl',
    lg: 'h-12 w-12 rounded-2xl',
  };

  return (
    <div className={cx('flex shrink-0 items-center justify-center border shadow-2xs transition-colors', toneClass[tone], sizeClass[size], className)}>
      {children}
    </div>
  );
}

export function AppSectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex items-start justify-between gap-3 px-1', className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="app-label">{eyebrow}</p> : null}
        <h2 className="app-title truncate text-base font-bold sm:text-lg">{title}</h2>
        {description ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function SecondaryScreenHeader({
  eyebrow,
  title,
  description,
  onBack,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  onBack: () => void;
  className?: string;
}) {
  const { t } = useLocale();
  return (
    <div className={cx('app-secondary-header sticky top-0 z-40 -mx-1 flex items-center gap-3 rounded-2xl border border-border/60 bg-card/90 px-2 py-2.5 shadow-xs backdrop-blur-xl', className)}>
      <AppButton
        type="button"
        tone="ghost"
        onClick={onBack}
        className="app-back-button h-9 w-9 shrink-0 rounded-xl p-0"
        aria-label={t('regionMismatch.back')}
      >
        <ArrowLeft className="h-4 w-4" />
      </AppButton>
      <div className="min-w-0">
        {eyebrow ? <p className="app-label">{eyebrow}</p> : null}
        <h2 className="truncate text-base font-bold tracking-tight text-foreground">{title}</h2>
        {description ? <p className="truncate font-mono text-xs text-muted-foreground">{description}</p> : null}
      </div>
    </div>
  );
}

export function AppChip({
  children,
  active = false,
  tone = 'rose',
  className,
}: {
  children: ReactNode;
  active?: boolean;
  tone?: AccentTone;
  className?: string;
}) {
  const activeClass: Record<AccentTone, string> = {
    blue: 'border-cyan-500/50 bg-cyan-500 text-white shadow-md shadow-cyan-500/20',
    emerald: 'border-emerald-500/50 bg-emerald-500 text-white shadow-md shadow-emerald-500/20',
    amber: 'border-amber-500/50 bg-amber-500 text-white shadow-md shadow-amber-500/20',
    rose: 'border-rose-500/50 bg-rose-600 text-white shadow-md shadow-rose-600/20',
    slate: 'border-slate-500/50 bg-slate-700 text-white shadow-md shadow-slate-700/20',
  };

  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-semibold transition-[color,background-color,border-color,box-shadow]',
        active ? activeClass[tone] : 'border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/40',
        className
      )}
    >
      {children}
    </span>
  );
}

export function AppButton({
  children,
  className,
  tone = 'primary',
  fullWidth = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: Tone;
  fullWidth?: boolean;
}) {
  const toneClass: Record<Tone, string> = {
    primary: 'bg-rose-600 text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500 active:scale-[0.98]',
    secondary: 'border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20',
    danger: 'border border-rose-500/40 bg-rose-500/15 text-rose-600 hover:bg-rose-500/25',
    ghost: 'border border-border/60 bg-muted/20 text-foreground hover:bg-muted/40 shadow-xs',
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      type="button"
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 disabled:pointer-events-none disabled:opacity-50',
        toneClass[tone],
        fullWidth && 'w-full',
        className
      )}
    >
      {children}
    </motion.button>
  );
}

export function AppField({
  label,
  icon,
  endAdornment,
  className,
  inputClassName,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: ReactNode;
  endAdornment?: ReactNode;
  inputClassName?: string;
}) {
  return (
    <div className={cx('space-y-1.5', className)}>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="relative">
        {icon ? <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</div> : null}
        <input
          {...props}
          className={cx(
            'w-full rounded-xl border border-border/60 bg-card py-3 pr-4 text-sm font-medium text-foreground shadow-xs outline-none transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-50',
            icon ? 'pl-11' : 'pl-4',
            endAdornment && 'pr-11',
            inputClassName
          )}
        />
        {endAdornment ? <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{endAdornment}</div> : null}
      </div>
    </div>
  );
}

export function AppAlert({
  children,
  tone = 'danger',
  className,
}: {
  children: ReactNode;
  tone?: 'danger' | 'success' | 'info';
  className?: string;
}) {
  const toneClass = {
    danger: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
    success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    info: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
  };

  return <div className={cx('rounded-xl border p-3.5 text-xs font-medium leading-relaxed', toneClass[tone], className)}>{children}</div>;
}

export function BottomSheet({
  open,
  title,
  eyebrow = 'Pilih Data',
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end bg-slate-950/60 backdrop-blur-sm">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label={t('about.close')} />
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative w-full rounded-t-3xl border-t border-border/60 bg-card p-5 shadow-2xl space-y-4"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-muted-foreground/30" />
        <div className="flex items-center justify-between gap-4 border-b border-border/40 pb-3">
          <div className="min-w-0">
            <p className="app-label">{eyebrow}</p>
            <h3 className="truncate text-base font-bold text-foreground">{title}</h3>
          </div>
          <AppButton tone="ghost" onClick={onClose} className="h-8 w-8 rounded-xl p-0">
            <X className="h-4 w-4" />
          </AppButton>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export { cx };
