import { AlertTriangle, CheckCircle2, ClipboardCheck, Cpu, MapPin, Network, ChevronRight, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import type { DeviceItem, ValidationProgressPayload, ValidatorValidationHistoryItem } from '../services/api';
import { useLocale } from '../lib/locale';
import { AppLoader } from './app-loader';
import { MetricCard } from './metric-card';
import { RegionalProgressChart } from './regional-progress-chart';
import { StatusBadge } from './status-badge';
import { ValidationPrioritySection } from './validation-priority-section';
import { formatRelativeDate } from '../lib/validator-app';

type DashboardHomeViewProps = {
  dataError: string;
  devices: DeviceItem[];
  isDataLoading: boolean;
  lastScopeSyncLabel: string;
  progressData?: ValidationProgressPayload | null;
  progressLoading?: boolean;
  showSyncTimezone?: boolean;
  totalActionNeeded: number;
  totalDevices: number;
  totalPops: number;
  totalValidated: number;
  validatorHistory?: ValidatorValidationHistoryItem[];
  validatorSubmittedTotal?: number;
  validatorLastSubmittedAt?: string | null;
  onOpenAssets: () => void;
  onOpenDevice: (device: DeviceItem) => void;
  onOpenValidationHistory: () => void;
  onRetryData?: () => void;
};

const pageTransition = { duration: 0.18, ease: 'easeOut' } as const;
const slidePageIn = { opacity: 1, x: 0, y: 0 } as const;

export function DashboardHomeView({
  dataError,
  devices,
  isDataLoading,
  lastScopeSyncLabel,
  progressData,
  progressLoading = false,
  showSyncTimezone = false,
  totalActionNeeded,
  totalDevices,
  totalPops,
  totalValidated,
  validatorHistory = [],
  validatorSubmittedTotal = 0,
  validatorLastSubmittedAt = null,
  onOpenAssets,
  onOpenDevice,
  onOpenValidationHistory,
  onRetryData,
}: DashboardHomeViewProps) {
  const { t } = useLocale();

  return (
    <motion.main
      key="home"
      id="main-content"
      tabIndex={-1}
      initial={{ opacity: 0, x: -12 }}
      animate={slidePageIn}
      exit={{ opacity: 0, x: 12 }}
      transition={pageTransition}
      className="app-page-x app-page-bottom flex-1 space-y-8"
    >
      {/* Scope Summary Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Network className="size-4 text-primary" aria-hidden="true" /> {t('dashboard.scopeSummary')}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t('dashboard.lastSync')}: {isDataLoading ? t('dashboard.loadingBackend') : lastScopeSyncLabel}{showSyncTimezone ? ' WIB' : ''}
            </p>
          </div>
          <StatusBadge type="optimal" />
        </div>

        {/* 4 Metric Cards Grid */}
        <div className="grid grid-cols-2 gap-2">
          <MetricCard label={t('dashboard.totalPop')} value={totalPops} unit="POP" icon={MapPin} onClick={onOpenAssets} />
          <MetricCard label={t('dashboard.totalDevice')} value={totalDevices} unit="Asset" icon={Cpu} onClick={onOpenAssets} />
          <MetricCard
            label={t('dashboard.needsValidation')}
            value={totalActionNeeded}
            unit="Asset"
            icon={AlertTriangle}
            onClick={() => document.getElementById('validation-priority')?.scrollIntoView()}
          />
          <MetricCard label={t('dashboard.validated')} value={totalValidated} unit="Asset" icon={CheckCircle2} onClick={onOpenValidationHistory} />
        </div>

        {/* My Submissions banner */}
        <button
          type="button"
          onClick={onOpenValidationHistory}
          className="flex w-full items-center gap-3 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-3 text-start transition-[border-color,background-color] duration-200 hover:border-primary/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transform-none"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[var(--app-radius-control)] border border-primary/20 bg-primary/10 text-primary">
            <ClipboardCheck className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{t('dashboard.mySubmissions')}</p>
            <p className="font-mono text-base font-semibold leading-tight tabular-nums text-foreground">{validatorSubmittedTotal} <span className="text-xs font-normal text-muted-foreground">Asset</span></p>
          </div>
          <div className="min-w-0 text-end">
            <p className="text-xs font-medium text-muted-foreground">{t('dashboard.lastSubmit')}</p>
            <p className="font-mono text-xs font-semibold text-primary">
              {formatRelativeDate(validatorLastSubmittedAt)}
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" aria-hidden="true" />
        </button>

        {dataError ? (
          <div role="alert" className="rounded-[var(--app-radius-control)] border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            <p>{dataError}</p>
            {onRetryData ? (
              <button
                type="button"
                onClick={onRetryData}
                className="mt-2 inline-flex items-center gap-1.5 rounded-[var(--app-radius-control)] border border-rose-500/40 bg-card px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/10 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring dark:text-rose-300"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {t('qr.retry')}
              </button>
            ) : null}
          </div>
        ) : null}
        {isDataLoading ? (
          <AppLoader variant="inline" label={t('dashboard.loadingBackend')} />
        ) : null}
      </section>

      {/* Regional Progress Chart */}
      <RegionalProgressChart data={progressData} isLoading={progressLoading} />

      {/* Priority Validation Queue */}
      <ValidationPrioritySection
        devices={devices}
        validatorHistory={validatorHistory}
        onOpenAssets={onOpenAssets}
        onOpenDevice={onOpenDevice}
      />
    </motion.main>
  );
}
