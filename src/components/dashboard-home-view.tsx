import { AlertTriangle, CheckCircle2, ClipboardCheck, Cpu, MapPin, Network, ChevronRight } from 'lucide-react';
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
}: DashboardHomeViewProps) {
  const { t } = useLocale();

  return (
    <motion.main
      key="home"
      initial={{ opacity: 0, x: -12 }}
      animate={slidePageIn}
      exit={{ opacity: 0, x: 12 }}
      transition={pageTransition}
      className="app-page-x app-page-bottom flex-1 space-y-6"
    >
      {/* Scope Summary Section */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Network className="size-4 text-rose-500" aria-hidden="true" /> {t('dashboard.scopeSummary')}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {t('dashboard.lastSync')}: {isDataLoading ? t('dashboard.loadingBackend') : lastScopeSyncLabel}{showSyncTimezone ? ' WIB' : ''}
            </p>
          </div>
          <StatusBadge type="optimal" />
        </div>

        {/* 4 Metric Cards Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <MetricCard label={t('dashboard.totalPop')} value={totalPops} unit="POP" icon={MapPin} />
          <MetricCard label={t('dashboard.totalDevice')} value={totalDevices} unit="Asset" icon={Cpu} />
          <MetricCard label={t('dashboard.needsValidation')} value={totalActionNeeded} unit="Asset" icon={AlertTriangle} />
          <MetricCard label={t('dashboard.validated')} value={totalValidated} unit="Asset" icon={CheckCircle2} />
        </div>

        {/* My Submissions banner */}
        <button
          type="button"
          onClick={onOpenValidationHistory}
          className="flex w-full items-center gap-3 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-3.5 text-left transition-[border-color,background-color] duration-200 hover:border-rose-500/40 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transform-none"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500">
            <ClipboardCheck className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{t('dashboard.mySubmissions')}</p>
            <p className="font-mono text-base font-semibold leading-tight tabular-nums text-foreground">{validatorSubmittedTotal} <span className="text-xs font-normal text-muted-foreground">Asset</span></p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-medium text-muted-foreground">{t('dashboard.lastSubmit')}</p>
            <p className="max-w-[7rem] truncate font-mono text-xs font-semibold text-rose-500 dark:text-rose-400">
              {formatRelativeDate(validatorLastSubmittedAt)}
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" aria-hidden="true" />
        </button>

        {dataError ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {dataError}
          </div>
        ) : null}
        {isDataLoading ? (
          <AppLoader variant="inline" label={t('dashboard.loadingBackend')} className="px-1" />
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
