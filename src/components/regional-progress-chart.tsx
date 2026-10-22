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

const chartColors = ['#e11d48', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#0ea5e9', '#ec4899', '#6366f1'];

function formatPointLabel(value?: string) {
  if (!value) return '-';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(date);
}

function RegionalProgressChartComponent({ data, isLoading }: RegionalProgressChartProps) {
  const { t } = useLocale();
  const [isLegendOpen, setIsLegendOpen] = useState(false);
  const regions = data?.regions || [];
  const points = regions[0]?.points || [];

  const overallStats = useMemo(() => {
    if (!regions.length) return { rate: 0, validated: 0, total: 0 };
    let sumValidated = 0;
    let sumTotal = 0;
    regions.forEach((r) => {
      const lastPoint = r.points[r.points.length - 1];
      if (lastPoint) {
        sumValidated += lastPoint.validated || 0;
        sumTotal += lastPoint.total || 0;
      }
    });
    const rate = sumTotal > 0 ? Math.round((sumValidated / sumTotal) * 100) : 0;
    return { rate, validated: sumValidated, total: sumTotal };
  }, [regions]);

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
      return {
        ...region,
        color: chartColors[regionIndex % chartColors.length],
        latestRate: latestPoint?.rate || 0,
        latestValidated: latestPoint?.validated || 0,
        path,
      };
    });
  }, [points.length, regions]);

  // Circular gauge calculations
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (overallStats.rate / 100) * circumference;

  return (
    <AppCard className="space-y-4 p-4">
      <div className="flex items-start justify-between gap-3 border-b border-border/40 pb-3">
        <div className="flex min-w-0 items-start gap-3">
          <AppIconTile size="sm" tone="rose" className="h-9 w-9 rounded-xl shadow-none">
            <TrendingUp className="h-4 w-4 text-rose-500" />
          </AppIconTile>
          <div className="min-w-0">
            <p className="app-label">{t('regional.subtitle')}</p>
            <h3 className="truncate text-sm font-bold text-foreground">{t('regional.title')}</h3>
          </div>
        </div>
        <div className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
          {data?.range.month ? t('regional.monthly') : t('regional.yearly')}
        </div>
      </div>

      {isLoading ? (
        <AppLoader variant="inline" label={t('regional.loading')} />
      ) : chartLines.length ? (
        <>
          {/* 360° Circular Progress Ring Gauge (Cyber-Glow 2026 Style) */}
          <div className="flex items-center gap-4 rounded-xl border border-border/50 bg-card p-4 glass-inset">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="stroke-muted"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="stroke-rose-500 transition-all duration-1000 ease-out"
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                  style={{ filter: 'drop-shadow(0 0 6px rgba(225,29,72,0.6))' }}
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="font-mono tabular-nums text-lg font-bold text-foreground leading-none">{overallStats.rate}%</span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-muted-foreground mt-0.5">Verified</span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Cakupan Validasi</p>
              <h4 className="font-mono tabular-nums text-base font-bold text-foreground">
                {overallStats.validated} / {overallStats.total} <span className="font-mono text-xs font-normal text-muted-foreground">Asset</span>
              </h4>
              <p className="font-mono text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>{chartLines.length} Region Terhubung</span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border/50 bg-muted/15 p-3">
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

            <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-muted-foreground/60 border-t border-border/30 pt-1">
              <span>{formatPointLabel(points[0]?.date || points[0]?.bucket)}</span>
              <span>{formatPointLabel(points[Math.floor(points.length / 2)]?.date || points[Math.floor(points.length / 2)]?.bucket)}</span>
              <span>{formatPointLabel(points[points.length - 1]?.date || points[points.length - 1]?.bucket)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setIsLegendOpen(!isLegendOpen)}
              className="flex w-full items-center justify-between py-1 text-left font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>{t('regional.legend')} ({chartLines.length} Region)</span>
              <ChevronDown className={`size-3.5 transition-transform duration-200 ${isLegendOpen ? 'rotate-180' : ''}`} />
            </button>

            {isLegendOpen ? (
              <div className="grid grid-cols-2 gap-2 pt-1">
                {chartLines.map((line) => (
                  <div key={line.id} className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/20 p-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: line.color }} />
                      <span className="truncate font-semibold text-foreground">{line.name}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[10px] font-bold text-muted-foreground ml-1">{line.latestRate}%</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">
          {t('regional.empty')}
        </div>
      )}
    </AppCard>
  );
}

export const RegionalProgressChart = memo(RegionalProgressChartComponent);
