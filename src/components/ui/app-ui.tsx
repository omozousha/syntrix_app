import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { ArrowLeft, X } from 'lucide-react';
import { isIOS } from '../../lib/platform';
import { useLocale } from '../../lib/locale';

type Tone = 'primary' | 'secondary' | 'danger' | 'ghost';
type AccentTone = 'blue' | 'emerald' | 'amber' | 'rose' | 'slate' | 'primary';

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export function useEscapeKey(onClose: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled, onClose]);
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keeps Tab inside the overlay and returns focus to the trigger on close. */
export function useFocusTrap<T extends HTMLElement>(active: boolean) {
  const containerRef = useRef<T>(null);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;
    const trigger = document.activeElement as HTMLElement | null;
    const items = (): HTMLElement[] => {
      const list: HTMLElement[] = [];
      container.querySelectorAll<HTMLElement>(FOCUSABLE).forEach((el) => {
        if (el.offsetParent !== null) list.push(el);
      });
      return list;
    };
    const first = items()[0];
    first?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const list = items();
      if (!list.length) return;
      const head = list[0];
      const tail = list[list.length - 1];
      // Include the container itself: focus can land there before any child.
      if (event.shiftKey && (document.activeElement === head || document.activeElement === container)) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault();
        head.focus();
      }
    };

    container.addEventListener('keydown', onKeyDown);
    return () => {
      container.removeEventListener('keydown', onKeyDown);
      trigger?.focus?.();
    };
  }, [active]);

  return containerRef;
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
    blue: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
    primary: 'bg-accent text-accent-foreground border-border',
  };
  const sizeClass = {
    sm: 'h-8 w-8 rounded-[var(--app-radius-control)]',
    md: 'h-10 w-10 rounded-[var(--app-radius-control)]',
    lg: 'h-12 w-12 rounded-[var(--app-radius-card)]',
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
        {description ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-600 dark:text-slate-400 leading-relaxed">{description}</p> : null}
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
    <div className={cx('-mx-1 flex items-center gap-3 rounded-[var(--app-radius-card)] border border-border/60 bg-card/90 px-2 py-2.5 shadow-xs backdrop-blur-md', className)}>
      {/* iOS relies on the standard edge-swipe back gesture (plus the
          in-app gesture handler); Android keeps the visible back button. */}
      {!isIOS ? (
        <AppButton
          type="button"
          tone="ghost"
          onClick={onBack}
          className="app-back-button h-11 w-11 shrink-0 rounded-[var(--app-radius-control)] p-0"
          aria-label={t('regionMismatch.back')}
        >
          <ArrowLeft className="h-4 w-4" />
        </AppButton>
      ) : null}
      <div className="min-w-0">
        {eyebrow ? <p className="app-label">{eyebrow}</p> : null}
        <h2 className="truncate text-base font-bold tracking-tight text-foreground">{title}</h2>
        {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
      </div>
    </div>
  );
}

export function AppChip({
  children,
  active = false,
  tone = 'primary',
  className,
}: {
  children: ReactNode;
  active?: boolean;
  tone?: AccentTone;
  className?: string;
}) {
  const activeClass: Record<AccentTone, string> = {
    blue: 'border-cyan-700/50 bg-cyan-700 text-white shadow-md shadow-cyan-700/20',
    emerald: 'border-emerald-700/50 bg-emerald-700 text-white shadow-md shadow-emerald-700/20',
    amber: 'border-amber-700/50 bg-amber-700 text-white shadow-md shadow-amber-700/20',
    rose: 'border-rose-500/50 bg-rose-600 text-white shadow-md shadow-rose-600/20',
    slate: 'border-slate-500/50 bg-slate-700 text-white shadow-md shadow-slate-700/20',
    primary: 'border-primary/50 bg-primary text-primary-foreground shadow-md shadow-primary/20',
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
    primary: 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90 active:scale-[0.96]',
    secondary: 'border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20',
    danger: 'border border-rose-500/40 bg-rose-500/15 text-rose-600 hover:bg-rose-500/25',
    ghost: 'border border-border/60 bg-muted/20 text-foreground hover:bg-muted/40 shadow-xs',
  };

  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      type="button"
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-[var(--app-radius-control)] px-4 py-3 text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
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
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: ReactNode;
  endAdornment?: ReactNode;
  inputClassName?: string;
}) {
  const inputId = id || useId();
  return (
    <div className={cx('space-y-1.5', className)}>
      <label htmlFor={inputId} className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="relative">
        {icon ? <div className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</div> : null}
        <input
          {...props}
          id={inputId}
          className={cx(
            'w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card py-3 pe-4 text-base font-medium text-foreground shadow-xs outline-none sm:text-sm transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring disabled:opacity-50',
            icon ? 'ps-11' : 'ps-4',
            endAdornment && 'pe-14',
            inputClassName
          )}
        />
        {endAdornment ? <div className="absolute end-3.5 top-1/2 -translate-y-1/2">{endAdornment}</div> : null}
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

  return <div role={tone === 'danger' ? 'alert' : tone === 'success' ? 'status' : undefined} className={cx('rounded-[var(--app-radius-control)] border p-3.5 text-xs font-medium leading-relaxed', toneClass[tone], className)}>{children}</div>;
}

export function BottomSheet({
  open,
  title,
  eyebrow,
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
  useEscapeKey(onClose, open);
  const sheetRef = useFocusTrap<HTMLDivElement>(open);
  if (!open) return null;

  // Portal to body: a fixed overlay rendered inside an animated (transformed)
  // ancestor is positioned against that ancestor, not the viewport, which
  // shifted the sheet sideways in the validation form.
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end bg-slate-950/60 backdrop-blur-sm">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label={t('about.close')} tabIndex={-1} />
      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative max-h-[85vh] supports-[height:100dvh]:max-h-[85dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-border/60 bg-card p-5 pb-[calc(var(--safe-area-bottom)+1.25rem)] shadow-2xl space-y-4"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-muted-foreground/30" />
        <div className="flex items-center justify-between gap-4 border-b border-border/40 pb-3">
          <div className="min-w-0">
            <p className="app-label">{eyebrow || t('validation.selectMaster')}</p>
            <h3 className="truncate text-base font-bold text-foreground">{title}</h3>
          </div>
          <AppButton tone="ghost" onClick={onClose} className="h-11 w-11 rounded-[var(--app-radius-control)] p-0" aria-label={t('about.close')}>
            <X className="h-4 w-4" />
          </AppButton>
        </div>
        {children}
      </motion.div>
    </div>,
    document.body
  );
}

export { cx };
