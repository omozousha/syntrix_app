import { memo } from 'react';
import { useLocale } from '../lib/locale';
import type { BadgeStatus } from '../lib/validator-app';

function StatusBadgeComponent({ type }: { type: BadgeStatus }) {
  const { t } = useLocale();
  const labels = {
    optimal: t('status.optimal'),
    warning: t('status.warning'),
    critical: t('status.critical'),
  };
  const styles = {
    optimal: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
    critical: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
  };

  return (
    <div className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${styles[type]}`}>
      <span className={`size-1.5 shrink-0 rounded-full ${type === 'optimal' ? 'bg-emerald-500' : type === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`} aria-hidden="true" />
      <span>{labels[type]}</span>
    </div>
  );
}

export const StatusBadge = memo(StatusBadgeComponent);
