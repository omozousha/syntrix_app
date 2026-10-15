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
    optimal: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30',
    warning: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
    critical: 'bg-rose-500/10 text-rose-500 border-rose-500/30',
  };

  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider rounded-full border ${styles[type]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${type === 'optimal' ? 'bg-emerald-500 animate-pulse' : type === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`} />
      <span>{labels[type]}</span>
    </div>
  );
}

export const StatusBadge = memo(StatusBadgeComponent);
