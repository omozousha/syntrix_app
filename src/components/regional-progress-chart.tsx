import { memo, useMemo, useState } from 'react';
import { ChevronDown, TrendingUp } from 'lucide-react';
import type { ValidationProgressPayload } from '../services/api';
import { AppLoader } from './app-loader';
import { AppCard, AppIconTile } from './ui/app-ui';
import { useLocale } from '../lib/locale';

type RegionalProgressChartProps = {
  data?: ValidationProgressPayload | null;
  isLoading?: boolean;
};

// Vibrant high-contrast base palette with golden-angle HSL distribution for dynamic/extra regions
const BASE_PALETTE = [
  '#6A5CD2', // primary
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#0ea5e9', // sky
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
  '#6366f1', // indigo
  '#84cc16', // lime
  '#d946ef', // fuchsia
];

function getRegionColor(index: number, total: number): string {
  if (total <= BASE_PALETTE.length) {
    return BASE_PALETTE[index % BASE_PALETTE.length];
  }
  // Golden ratio angle (137.508°) distributes hues uniformly across 360° without collision
  const hue = Math.round((index * 137.508) % 360);
  return `hsl(${hue}, 82%, 52%)`;
}

function formatPointLabel(value?: string) {
  if (!value) return '-';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(date);
}

function RegionalProgressChartComponent({ data, isLoading }: RegionalProgressChartProps) {
  const { t } = useLocale();
  const [isLegendOpen, setIsLegendOpen] = useState(true);
  const regions = data?.regions || [];
  const points = regions[0]?.points || [];

  const chartLines = useMemo(() => {
    const width = 300;
    const height = 112;
    const maxRate = 100;
    const pointCount = Math.max(points.length, 1);

    return regions.map((region, regionIndex) => {
      const path = region.points
        .map((point, index) => {
          const x = pointCount === 1 ? 0 : (index / (pointCount - 1)) * width;
          const y = height - (Math.min(Math.max(point.rate, 0), maxRate) / maxRate) * height;
          return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(' ');

      const latestPoint = region.points[region.points.length - 1];
      const regionId = region.region_id || `region-${regionIndex}`;
      const regionName = region.region_name || 'Region';

      return {
        ...region,
        id: regionId,
        name: regionName,
        color: getRegionColor(regionIndex, regions.length),
        latestRate: latestPoint?.rate || 0,
        latestValidated: latestPoint?.validated || 0,
        path,
      };
    });
  }, [points.length, regions]);

  return (
    <AppCard className="space-y-4 p-4">
      <div className="flex items-start justify-between gap-3 border-b border-border/40 pb-3">
        <div className="flex min-w-0 items-start gap-3">
          <AppIconTile size="sm" tone="primary" className="h-9 w-9 shrink-0 rounded-[var(--app-radius-control)] shadow-none">
            <TrendingUp className="h-4 w-4 text-primary" />
          </AppIconTile>
          <div className="min-w-0">
            <p className="app-label">{t('regional.subtitle')}</p>
            <h2 className="text-sm font-bold text-foreground">{t('regional.title')}</h2>
          </div>
        </div>
        <div className="shrink-0 rounded-full border border-border/60 bg-muted/30 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {data?.range.month ? t('regional.monthly') : t('regional.yearly')}
        </div>
      </div>

      {isLoading ? (
        <AppLoader variant="inline" label={t('regional.loading')} />
      ) : chartLines.length ? (
        <>
          <div className="rounded-[var(--app-radius-control)] border border-border/50 bg-muted/15 p-3">
            <svg viewBox="0 0 300 128" className="h-36 w-full overflow-visible" role="img" aria-label="Line chart progress validasi region">
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = 112 - (tick / 100) * 112;
                return (
                  <g key={tick}>
                    <line x1="0" x2="300" y1={y} y2={y} stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="4 5" />
                    <text x="0" y={Math.max(y - 2, 8)} fontSize="8" fill="currentColor" fillOpacity="0.4" fontFamily="monospace">
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {chartLines.map((line) => (
                <g key={line.id}>
                  <path d={line.path} fill="none" stroke={line.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {line.points.map((point, index) => {
                    const x = points.length === 1 ? 0 : (index / (points.length - 1)) * 300;
                    const y = 112 - (Math.min(Math.max(point.rate, 0), 100) / 100) * 112;
                    return (
                      <circle
                        key={`${line.id}-${point.date || point.bucket}-${index}`}
                        cx={x}
                        cy={y}
                        r="3"
                        fill={line.color}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                      />
                    );
                  })}
                </g>
              ))}
            </svg>

            <div className="mt-2 flex items-center justify-between font-mono text-xs text-muted-foreground/60 border-t border-border/30 pt-1">
              <span>{formatPointLabel(points[0]?.date || points[0]?.bucket)}</span>
              <span>{formatPointLabel(points[Math.floor(points.length / 2)]?.date || points[Math.floor(points.length / 2)]?.bucket)}</span>
              <span>{formatPointLabel(points[points.length - 1]?.date || points[points.length - 1]?.bucket)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              aria-expanded={isLegendOpen}
              onClick={() => setIsLegendOpen(!isLegendOpen)}
              className="flex w-full items-center justify-between py-1 text-start text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>{t('regional.legend')} ({chartLines.length} Region)</span>
              <ChevronDown className={`size-3.5 shrink-0 transition-transform duration-200 ${isLegendOpen ? 'rotate-180' : ''}`} />
            </button>

            {isLegendOpen ? (
              <div className="grid grid-cols-2 gap-2 pt-1">
                {chartLines.map((line) => (
                  <div key={line.id} className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/20 p-2 text-xs">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: line.color }} />
                      <span className="min-w-0 font-semibold text-foreground">{line.name}</span>
                    </div>
                    <span className="ms-1 shrink-0 font-mono text-xs font-bold tabular-nums text-muted-foreground">{line.latestRate}%</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <div className="rounded-[var(--app-radius-control)] border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">
          {t('regional.empty')}
        </div>
      )}
    </AppCard>
  );
}

export const RegionalProgressChart = memo(RegionalProgressChartComponent);
