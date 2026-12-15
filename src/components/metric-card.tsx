import { memo } from 'react';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { AppIconTile, cx } from './ui/app-ui';

type MetricCardProps = {
  label: string;
  value: string | number;
  unit: string;
  trend?: number;
  icon: LucideIcon;
  onClick?: () => void;
};

function MetricCardComponent({ label, value, unit, trend, icon: Icon, onClick }: MetricCardProps) {
  const className = cx(
    'gpu-layer flex min-h-[64px] items-center gap-3 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-3',
    onClick && 'w-full cursor-pointer text-start transition-[border-color,transform] hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring'
  );
  const content = (
    <>
      <AppIconTile size="md" tone="primary" className="h-9 w-9 shrink-0 shadow-none">
        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      </AppIconTile>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <p className="min-w-0 text-xs font-medium text-muted-foreground">{label}</p>
          {trend ? (
            <span className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${trend > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {trend > 0 ? '+' : ''}{trend}%
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1 text-foreground">
          <span className="shrink-0 font-mono text-lg font-semibold leading-tight tabular-nums">{value}</span>
          <span className="min-w-0 font-mono text-xs text-muted-foreground">{unit}</span>
        </p>
      </div>
    </>
  );

  if (!onClick) {
    return <motion.div className={className}>{content}</motion.div>;
  }

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', damping: 25, stiffness: 350 }}
      className={className}
    >
      {content}
    </motion.button>
  );
}

export const MetricCard = memo(MetricCardComponent);
