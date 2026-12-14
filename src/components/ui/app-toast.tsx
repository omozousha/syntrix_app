import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '../../lib/locale';
import { cx } from './app-ui';

export type AppToastTone = 'success' | 'info' | 'warning' | 'error';

type AppToastProps = {
  open: boolean;
  tone?: AppToastTone;
  title: string;
  description?: string;
  autoCloseMs?: number;
  onClose: () => void;
};

const toneConfig = {
  success: {
    wrap: 'border-emerald-500/30 bg-emerald-950/90 text-emerald-100 shadow-emerald-950/40',
    icon: 'text-emerald-400',
    iconNode: CheckCircle2,
  },
  info: {
    wrap: 'border-border/60 bg-card/95 text-foreground shadow-lg',
    icon: 'text-cyan-400',
    iconNode: Info,
  },
  warning: {
    wrap: 'border-amber-500/30 bg-amber-950/90 text-amber-100 shadow-amber-950/40',
    icon: 'text-amber-400',
    iconNode: AlertTriangle,
  },
  error: {
    wrap: 'border-rose-500/30 bg-rose-950/90 text-rose-100 shadow-rose-950/40',
    icon: 'text-rose-400',
    iconNode: XCircle,
  },
} satisfies Record<AppToastTone, { wrap: string; icon: string; iconNode: typeof Info }>;

export function AppToast({
  open,
  tone = 'info',
  title,
  description,
  autoCloseMs,
  onClose,
}: AppToastProps) {
  const { t } = useLocale();
  const config = toneConfig[tone];
  const Icon = config.iconNode;

  const effectiveAutoCloseMs = autoCloseMs ?? (tone === 'error' ? 0 : 6000);

  useEffect(() => {
    if (!open || effectiveAutoCloseMs <= 0) return;
    const timeout = window.setTimeout(onClose, effectiveAutoCloseMs);
    return () => window.clearTimeout(timeout);
  }, [effectiveAutoCloseMs, onClose, open, title, description, tone]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-[calc(var(--safe-area-bottom)+1rem)] left-1/2 z-[190] w-[min(calc(100%-1.5rem),28rem)] -translate-x-1/2"
    >
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ y: 80, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="pointer-events-auto"
          >
          <div className={cx('flex items-center justify-between gap-3 rounded-[var(--app-radius-card)] border p-3.5 shadow-2xl', config.wrap)}>
            <div className="flex min-w-0 items-center gap-3">
              <Icon className={cx('h-5 w-5 shrink-0', config.icon)} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-medium opacity-80">{title}</p>
                {description ? <p className="mt-0.5 text-xs font-semibold tracking-tight">{description}</p> : null}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg p-1.5 transition-colors hover:bg-white/10 active:scale-[0.96]"
              aria-label={t('about.close')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
