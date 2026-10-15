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
    wrap: 'border-cyan-500/30 bg-slate-900/90 text-slate-100 shadow-slate-950/40',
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
  autoCloseMs = 3000,
  onClose,
}: AppToastProps) {
  const { t } = useLocale();
  const config = toneConfig[tone];
  const Icon = config.iconNode;

  useEffect(() => {
    if (!open || autoCloseMs <= 0) return;
    const timeout = window.setTimeout(onClose, autoCloseMs);
    return () => window.clearTimeout(timeout);
  }, [autoCloseMs, onClose, open, title, description, tone]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ y: 80, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 80, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="fixed bottom-[calc(var(--safe-area-bottom)+1rem)] left-1/2 z-[190] w-[min(calc(100%-1.5rem),26rem)] -translate-x-1/2"
          role="status"
          aria-live="polite"
        >
          <div className={cx('flex items-center justify-between gap-3 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl glass-inset', config.wrap)}>
            <div className="flex min-w-0 items-center gap-3">
              <Icon className={cx('h-5 w-5 shrink-0', config.icon)} />
              <div className="min-w-0">
                <p className="font-mono text-[9px] font-bold uppercase tracking-wider opacity-80">{title}</p>
                {description ? <p className="truncate text-xs font-semibold tracking-tight mt-0.5">{description}</p> : null}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg p-1.5 transition-colors hover:bg-white/10 active:scale-95"
              aria-label={t('about.close')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
