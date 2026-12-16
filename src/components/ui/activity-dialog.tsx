import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '../../lib/locale';
import { isIOS } from '../../lib/platform';
import { AppButton, cx, useEscapeKey, useFocusTrap } from './app-ui';

export type ActivityDialogTone = 'info' | 'success' | 'error' | 'warning' | 'loading';

type ActivityDialogProps = {
  open: boolean;
  tone?: ActivityDialogTone;
  title: string;
  description?: string;
  detail?: string;
  confirmLabel?: string;
  onClose?: () => void;
  closeOnBackdrop?: boolean;
};

const toneConfig: Record<ActivityDialogTone, { iconClass: string; titleClass: string; icon: typeof Info }> = {
  info: {
    iconClass: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400',
    titleClass: 'text-foreground',
    icon: Info,
  },
  success: {
    iconClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    titleClass: 'text-emerald-700 dark:text-emerald-400',
    icon: CheckCircle2,
  },
  error: {
    iconClass: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
    titleClass: 'text-rose-600 dark:text-rose-400',
    icon: XCircle,
  },
  warning: {
    iconClass: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    titleClass: 'text-amber-700 dark:text-amber-400',
    icon: AlertTriangle,
  },
  loading: {
    iconClass: 'border-primary/30 bg-primary/10 text-primary',
    titleClass: 'text-foreground',
    icon: Loader2,
  },
};

export function ActivityDialog({
  open,
  tone = 'info',
  title,
  description,
  detail,
  confirmLabel = 'Mengerti',
  onClose,
  closeOnBackdrop = true,
}: ActivityDialogProps) {
  const { t } = useLocale();
  const config = toneConfig[tone];
  const Icon = config.icon;
  const canClose = tone !== 'loading' && Boolean(onClose);
  useEscapeKey(() => onClose?.(), open && canClose);
  const dialogRef = useFocusTrap<HTMLDivElement>(open);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[180] flex items-center justify-center bg-slate-950/65 px-6 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="activity-dialog-title"
          aria-describedby={description ? 'activity-dialog-description' : undefined}
        >
          <button
            type="button"
            aria-label={t('about.close')}
            className="absolute inset-0"
            tabIndex={-1}
            onClick={canClose && closeOnBackdrop ? onClose : undefined}
          />
          <motion.div
            ref={dialogRef}
            initial={{ y: 20, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className={
              isIOS
                ? 'relative w-full max-w-[270px] rounded-[14px] border border-border/60 bg-card p-5 text-center shadow-2xl'
                : 'relative w-full max-w-sm rounded-[var(--app-radius-sheet)] border border-border/60 bg-card p-6 text-center shadow-2xl'
            }
          >
            {canClose && !isIOS ? (
              <button
                type="button"
                onClick={onClose}
                className="absolute end-4 top-4 flex h-11 w-11 items-center justify-center rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/40 transition-colors"
                aria-label={t('about.close')}
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}

            {!isIOS || tone === 'loading' ? (
              <div className={cx('mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[var(--app-radius-card)] border shadow-inner', config.iconClass)}>
                <Icon className={cx('h-7 w-7', tone === 'loading' && 'animate-spin')} aria-hidden="true" />
              </div>
            ) : null}
            <h3 id="activity-dialog-title" className={cx('text-lg font-bold tracking-tight', config.titleClass)}>
              {title}
            </h3>
            {description ? <p id="activity-dialog-description" className="mt-2 text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
            {detail ? (
              <div className="mt-4 rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 p-3 text-start text-xs leading-relaxed text-foreground">
                {detail}
              </div>
            ) : null}
            {canClose ? (
              isIOS ? (
                <div className="mt-4 flex flex-col divide-y divide-border/60 border-t border-border/60">
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-3 text-[17px] font-semibold text-primary transition-colors active:bg-muted/40"
                  >
                    {confirmLabel}
                  </button>
                </div>
              ) : (
                <AppButton type="button" onClick={onClose} fullWidth className="mt-5 py-3 text-xs">
                  {confirmLabel}
                </AppButton>
              )
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
