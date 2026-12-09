import { memo } from 'react';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { AppIconTile } from './ui/app-ui';

type MetricCardProps = {
  label: string;
  value: string | number;
  unit: string;
  trend?: number;
  icon: LucideIcon;
};

function MetricCardComponent({ label, value, unit, trend, icon: Icon }: MetricCardProps) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', damping: 25, stiffness: 350 }}
      className="gpu-layer flex min-h-[64px] items-center gap-3 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-3 transition-colors hover:border-primary/40"
    >
      <AppIconTile size="md" tone="rose" className="h-9 w-9 shrink-0 shadow-none">
        <Icon className="h-4 w-4 text-rose-500" aria-hidden="true" />
      </AppIconTile>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
          {trend ? (
            <span className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${trend > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {trend > 0 ? '+' : ''}{trend}%
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 flex items-baseline gap-1 truncate text-foreground">
          <span className="font-mono text-lg font-semibold leading-tight tabular-nums">{value}</span>
          <span className="truncate font-mono text-xs text-muted-foreground">{unit}</span>
        </p>
      </div>
    </motion.div>
  );
}

export const MetricCard = memo(MetricCardComponent);
