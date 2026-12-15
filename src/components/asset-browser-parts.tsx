import type { ReactNode } from 'react';
import { Briefcase, ChevronRight, Cpu, Filter, MapPin, Search } from 'lucide-react';
import { motion } from 'motion/react';
import type { DeviceItem, PopItem } from '../services/api';
import { useLocale, type LocaleKey } from '../lib/locale';
import { formatRelativeDate, getDeviceName, getDeviceSerial, getPopLocation, getPopName, getValidationStatus, toBadgeStatus } from '../lib/validator-app';
import { AppChip, AppIconTile, AppSectionHeading } from './ui/app-ui';
import { StatusBadge } from './status-badge';

export type DeviceStatusFilter = 'all' | 'queue' | 'unvalidated' | 'pending' | 'valid' | 'rejected';

export type DeviceTypeSummary = {
  type: string;
  count: number;
  lastUpdate: string | null;
  readyCount: number;
};

type AssetScreen = 'pops' | 'pop-detail' | 'device-list';

export const statusFilters: Array<{ value: DeviceStatusFilter; labelKey: LocaleKey }> = [
  { value: 'all', labelKey: 'asset.statusAll' },
  { value: 'queue', labelKey: 'asset.statusQueue' },
  { value: 'unvalidated', labelKey: 'asset.statusUnvalidated' },
  { value: 'pending', labelKey: 'asset.statusPending' },
  { value: 'valid', labelKey: 'asset.statusValid' },
  { value: 'rejected', labelKey: 'asset.statusRejected' },
];

export function getDeviceTypeKey(device: DeviceItem) {
  return String(device.device_type_key || device.asset_group || 'DEVICE').toUpperCase();
}

export function AssetBrowserHeader({
  countLabel,
  screen,
  selectedPop,
  onBack,
}: {
  countLabel: string;
  screen: AssetScreen;
  selectedPop?: PopItem | null;
  onBack: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="flex items-center justify-between">
      {screen === 'pops' ? (
        <div className="flex min-w-0 items-center gap-2.5">
          <AppIconTile size="sm" tone="primary">
            <Briefcase className="h-4 w-4" />
          </AppIconTile>
          <div>
            <p className="app-label">{t('app.asset')}</p>
            <h1 className="app-title text-base font-bold">{t('asset.overview')}</h1>
          </div>
        </div>
      ) : (
        <button type="button" onClick={onBack} className="flex min-w-0 items-center gap-2 text-start active:scale-[0.96] transition-transform">
          <AppIconTile size="sm" tone="slate" className="shrink-0">
            <ChevronRight className="h-4 w-4 rotate-180 text-foreground" />
          </AppIconTile>
          <span className="min-w-0 truncate text-xs font-medium text-primary">
            {screen === 'device-list' && selectedPop ? getPopName(selectedPop) : screen === 'device-list' ? t('asset.popDetail') : t('asset.overview')}
          </span>
        </button>
      )}
      <span className="shrink-0 font-mono tabular-nums rounded-full border border-border/60 bg-card px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
        {countLabel}
      </span>
    </div>
  );
}

export function AssetSearchBox({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <Search className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        type="search"
        name="asset-search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card py-2.5 ps-10 pe-3 text-base font-semibold text-foreground shadow-xs outline-none transition-[color,background-color,border-color,box-shadow,transform] placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring sm:text-sm"
      />
    </div>
  );
}

export function PopList({
  deviceCountByPopId,
  filteredPops,
  odpCountByPopId,
  onSelectPop,
  searchQuery,
  onClearSearch,
}: {
  deviceCountByPopId: Map<string, number>;
  filteredPops: PopItem[];
  odpCountByPopId: Map<string, number>;
  onSelectPop: (pop: PopItem) => void;
  searchQuery?: string;
  onClearSearch?: () => void;
}) {
  const { t } = useLocale();
  if (!filteredPops.length) {
    return (
      <EmptyState
        icon={<Search className="h-8 w-8 opacity-30" aria-hidden="true" />}
        title={t('asset.emptyPop')}
        action={
          searchQuery && onClearSearch ? (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex items-center gap-1.5 rounded-[var(--app-radius-control)] border border-border/60 bg-card px-3 py-2 text-xs font-semibold text-foreground shadow-xs transition-colors hover:border-primary/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t('asset.clearSearch')}
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-2">
      {filteredPops.map((pop) => (
        <motion.div
          key={pop.id}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="gpu-layer"
        >
          <button
            type="button"
            onClick={() => onSelectPop(pop)}
            className="w-full rounded-[var(--app-radius-card)] border border-border/60 bg-card p-3.5 text-start transition-[color,background-color,border-color,box-shadow,transform] hover:border-primary/40 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <AppIconTile size="md" tone="primary">
                  <MapPin className="h-5 w-5" />
                </AppIconTile>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-bold tracking-tight text-foreground">{getPopName(pop)}</h4>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{getPopLocation(pop)}</p>
                </div>
              </div>
              <StatusBadge type={toBadgeStatus(pop.validation_status || pop.status_pop)} />
            </div>

            <div className="flex items-center justify-between border-t border-border/40 pt-3">
              <div className="flex min-w-0 flex-wrap gap-4">
                <Stat label={t('app.device')} value={deviceCountByPopId.get(pop.id) || 0} />
                <Stat label="ODP" value={odpCountByPopId.get(pop.id) || 0} />
                <Stat label={t('asset.updated')} value={formatRelativeDate(pop.updated_at || pop.created_at)} />
              </div>
              <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                <span>{t('asset.backOpen')}</span>
                <ChevronRight className="h-3 w-3" />
              </span>
            </div>
          </button>
        </motion.div>
      ))}
    </div>
  );
}

export function PopDeviceTypeGrid({
  selectedPop,
  selectedPopDevices,
  summaries,
  onSelectDeviceType,
}: {
  selectedPop: PopItem;
  selectedPopDevices: DeviceItem[];
  summaries: DeviceTypeSummary[];
  onSelectDeviceType: (type: string) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="space-y-4">
      <div className="app-surface rounded-[var(--app-radius-card)] p-4">
        <AppSectionHeading
          eyebrow={t('asset.popSelected')}
          title={getPopName(selectedPop)}
          description={getPopLocation(selectedPop)}
          action={
            <div className="text-end">
              <p className="app-label">{t('asset.updated')}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">{formatRelativeDate(selectedPop.updated_at || selectedPop.created_at)}</p>
            </div>
          }
          className="px-0"
        />
        <div className="mt-3.5 grid grid-cols-3 gap-2 max-[359px]:grid-cols-2">
          <Metric label={t('app.device')} value={selectedPopDevices.length} />
          <Metric label={t('asset.type')} value={summaries.length} />
          <Metric label="ODP" value={selectedPopDevices.filter((device) => getDeviceTypeKey(device) === 'ODP').length} />
        </div>
      </div>

      {summaries.length ? (
        <div className="grid grid-cols-3 gap-2 max-[359px]:grid-cols-2">
          {summaries.map((summary) => (
            <button
              key={summary.type}
              type="button"
              onClick={() => onSelectDeviceType(summary.type)}
              className="min-h-24 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-3 text-start shadow-xs transition-[color,background-color,border-color,box-shadow,transform] active:scale-[0.96] hover:border-primary/40 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
            >
              <AppIconTile size="sm" tone="primary">
                <Cpu className="h-4 w-4" />
              </AppIconTile>
              <p className="mt-2.5 truncate text-xs font-bold tracking-tight text-foreground">{summary.type}</p>
              <p className="font-mono tabular-nums text-xs font-bold text-muted-foreground">{summary.count} {t('asset.unit')}</p>
              <p className="mt-1 truncate font-mono text-xs text-muted-foreground/80">{formatRelativeDate(summary.lastUpdate)}</p>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Cpu className="h-8 w-8 opacity-30" />}
          title={t('asset.emptyDevicePop')}
          description={t('asset.emptyDevicePopDescription')}
        />
      )}
    </div>
  );
}

export function DeviceListScreen({
  deviceStatusFilter,
  deviceTypeTitle,
  filteredDevices,
  onOpenDevice,
  onStatusFilterChange,
}: {
  deviceStatusFilter: DeviceStatusFilter;
  deviceTypeTitle: string;
  filteredDevices: DeviceItem[];
  onOpenDevice: (device: DeviceItem) => void;
  onStatusFilterChange: (value: DeviceStatusFilter) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="space-y-4">
      <div className="app-surface rounded-[var(--app-radius-card)] p-4">
        <p className="app-label">{t('asset.deviceList')}</p>
        <h3 className="app-title mt-0.5 text-base font-bold">{deviceTypeTitle}</h3>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 overscroll-contain [mask-image:linear-gradient(to right,#000 calc(100%-20px),transparent)]">
        {statusFilters.map((item) => (
          <button key={item.value} type="button" aria-pressed={deviceStatusFilter === item.value} onClick={() => onStatusFilterChange(item.value)} className="shrink-0">
            <AppChip active={deviceStatusFilter === item.value}>{t(item.labelKey)}</AppChip>
          </button>
        ))}
      </div>

      {filteredDevices.length ? (
        <div className="space-y-2">
          {filteredDevices.map((device) => {
            const status = getValidationStatus(device) || device.status || 'unvalidated';
            const badgeTone = toBadgeStatus(status);
            const borderAccentClass =
              badgeTone === 'optimal'
                ? 'border-s-4 border-s-emerald-500'
                : badgeTone === 'warning'
                ? 'border-s-4 border-s-amber-500'
                : 'border-s-4 border-s-rose-500';
            return (
              <motion.div
                key={device.id}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                className="gpu-layer"
              >
                <button
                  type="button"
                  onClick={() => onOpenDevice(device)}
                  className={`flex w-full items-center gap-3 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-3.5 text-start transition-[color,background-color,border-color,box-shadow,transform] hover:border-primary/40 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring ${borderAccentClass}`}
                >
                  <AppIconTile size="md" tone="primary">
                    <Cpu className="h-5 w-5" />
                  </AppIconTile>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">{getDeviceName(device)}</p>
                    <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{getDeviceSerial(device)}</p>
                  </div>
                  <StatusBadge type={badgeTone} />
                </button>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<Filter className="h-7 w-7 opacity-30" />} title={t('asset.emptyDeviceFilter')} />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col">
      <span className="mb-0.5 text-xs font-medium text-muted-foreground">{label}</span>
      <span className="font-mono tabular-nums text-xs font-bold text-foreground">{value}</span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 p-2.5 text-center">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono tabular-nums text-lg font-bold leading-none text-foreground">{value}</p>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-[var(--app-radius-card)] border border-dashed border-border/60 bg-muted/10 p-8 text-center text-muted-foreground space-y-2">
      <div className="mx-auto flex justify-center text-muted-foreground/50">{icon}</div>
      <p className="text-xs font-medium text-foreground">{title}</p>
      {description ? <p className="text-xs text-muted-foreground leading-relaxed max-w-xs mx-auto">{description}</p> : null}
      {action ? <div className="flex justify-center pt-1">{action}</div> : null}
    </div>
  );
}
