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
      className="gpu-layer rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs"
    >
      <div className="flex min-h-[60px] items-center gap-3 rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3 glass-inset hover:border-primary/40 transition-colors">
        <AppIconTile size="md" tone="rose" className="h-9 w-9 rounded-xl shadow-none shrink-0">
          <Icon className="h-4 w-4 text-rose-500" />
        </AppIconTile>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="truncate font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
            {trend ? (
              <span className={`shrink-0 font-mono text-[9px] font-bold tabular-nums ${trend > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {trend > 0 ? '+' : ''}{trend}%
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-sm font-bold leading-tight tracking-tight text-foreground">
            <span className="font-mono tabular-nums text-base">{value}</span> <span className="font-mono text-[10px] text-muted-foreground uppercase">{unit}</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export const MetricCard = memo(MetricCardComponent);
