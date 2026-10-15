import type { ReactNode } from 'react';
import { Briefcase, ChevronRight, Cpu, Filter, MapPin, Search } from 'lucide-react';
import { motion } from 'motion/react';
import type { DeviceItem, PopItem } from '../services/api';
import { useLocale, type LocaleKey } from '../lib/locale';
import { formatRelativeDate, getDeviceName, getDeviceSerial, getPopLocation, getPopName, getValidationStatus, toBadgeStatus } from '../lib/validator-app';
import { AppChip, AppIconTile, AppSectionHeading, cx } from './ui/app-ui';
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
  onBack,
}: {
  countLabel: string;
  screen: AssetScreen;
  onBack: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="flex items-center justify-between px-1">
      {screen === 'pops' ? (
        <div className="flex items-center gap-2.5">
          <AppIconTile size="sm" tone="slate">
            <Briefcase className="h-4 w-4" />
          </AppIconTile>
          <div>
            <p className="app-label">{t('app.asset')}</p>
            <h2 className="app-title text-sm font-bold">{t('asset.overview')}</h2>
          </div>
        </div>
      ) : (
        <button type="button" onClick={onBack} className="flex items-center gap-2 text-left active:scale-[0.98] transition-transform">
          <AppIconTile size="sm" tone="slate">
            <ChevronRight className="h-4 w-4 rotate-180 text-foreground" />
          </AppIconTile>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-500">
            {screen === 'device-list' ? t('asset.popDetail') : t('asset.overview')}
          </span>
        </button>
      )}
      <span className="font-mono tabular-nums rounded-full border border-border/60 bg-card px-2.5 py-0.5 text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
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
      <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-border/60 bg-card py-2.5 pl-10 pr-3 text-xs font-semibold text-foreground shadow-2xs outline-none transition-all placeholder:text-muted-foreground focus:border-rose-500/50 focus:ring-2 focus:ring-rose-500/20"
      />
    </div>
  );
}

export function PopList({
  deviceCountByPopId,
  filteredPops,
  odpCountByPopId,
  onSelectPop,
}: {
  deviceCountByPopId: Map<string, number>;
  filteredPops: PopItem[];
  odpCountByPopId: Map<string, number>;
  onSelectPop: (pop: PopItem) => void;
}) {
  const { t } = useLocale();
  if (!filteredPops.length) {
    return <EmptyState icon={<Search className="h-8 w-8 opacity-30" />} title={t('asset.emptyPop')} />;
  }

  return (
    <div className="space-y-2.5">
      {filteredPops.map((pop) => (
        <motion.div
          key={pop.id}
          whileTap={{ scale: 0.98 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="gpu-layer rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs"
        >
          <button
            type="button"
            onClick={() => onSelectPop(pop)}
            className="w-full rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3.5 text-left glass-inset transition-all hover:border-primary/40 cursor-pointer"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <AppIconTile size="md" tone="rose">
                  <MapPin className="h-5 w-5 text-rose-500" />
                </AppIconTile>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-bold tracking-tight text-foreground">{getPopName(pop)}</h4>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">{getPopLocation(pop)}</p>
                </div>
              </div>
              <StatusBadge type={toBadgeStatus(pop.validation_status || pop.status_pop)} />
            </div>

            <div className="flex items-center justify-between border-t border-border/40 pt-3">
              <div className="flex gap-4">
                <Stat label={t('app.device')} value={deviceCountByPopId.get(pop.id) || 0} />
                <Stat label="ODP" value={odpCountByPopId.get(pop.id) || 0} />
                <Stat label={t('asset.updated')} value={formatRelativeDate(pop.updated_at || pop.created_at)} />
              </div>
              <span className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-rose-500">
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
      <div className="app-surface rounded-2xl p-4 glass-inset">
        <AppSectionHeading
          eyebrow={t('asset.popSelected')}
          title={getPopName(selectedPop)}
          description={getPopLocation(selectedPop)}
          action={
            <div className="text-right">
              <p className="app-label">{t('asset.updated')}</p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">{formatRelativeDate(selectedPop.updated_at || selectedPop.created_at)}</p>
            </div>
          }
          className="px-0"
        />
        <div className="mt-3.5 grid grid-cols-3 gap-2">
          <Metric label={t('app.device')} value={selectedPopDevices.length} tone="rose" />
          <Metric label={t('asset.type')} value={summaries.length} tone="emerald" />
          <Metric label="ODP" value={selectedPopDevices.filter((device) => getDeviceTypeKey(device) === 'ODP').length} tone="cyan" />
        </div>
      </div>

      {summaries.length ? (
        <div className="grid grid-cols-3 gap-2.5">
          {summaries.map((summary) => (
            <button
              key={summary.type}
              type="button"
              onClick={() => onSelectDeviceType(summary.type)}
              className="min-h-24 rounded-xl border border-border/60 bg-card p-3 text-left shadow-2xs transition-all active:scale-95 hover:border-primary/40 cursor-pointer"
            >
              <AppIconTile size="sm" tone="slate">
                <Cpu className="h-4 w-4 text-foreground" />
              </AppIconTile>
              <p className="mt-2.5 truncate text-xs font-bold tracking-tight text-foreground">{summary.type}</p>
              <p className="font-mono tabular-nums text-[10px] font-bold text-muted-foreground">{summary.count} {t('asset.unit')}</p>
              <p className="mt-1 truncate font-mono text-[8px] text-muted-foreground/80">{formatRelativeDate(summary.lastUpdate)}</p>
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
  selectedPop,
  onOpenDevice,
  onStatusFilterChange,
}: {
  deviceStatusFilter: DeviceStatusFilter;
  deviceTypeTitle: string;
  filteredDevices: DeviceItem[];
  selectedPop: PopItem | null;
  onOpenDevice: (device: DeviceItem) => void;
  onStatusFilterChange: (value: DeviceStatusFilter) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="space-y-4">
      <div className="app-surface rounded-2xl p-4 glass-inset">
        <p className="app-label">{t('asset.deviceList')}</p>
        <h3 className="app-title mt-0.5 text-base font-bold">{deviceTypeTitle}</h3>
        <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{selectedPop ? getPopName(selectedPop) : t('asset.popNotSelected')}</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {statusFilters.map((item) => (
          <button key={item.value} type="button" onClick={() => onStatusFilterChange(item.value)} className="shrink-0">
            <AppChip active={deviceStatusFilter === item.value}>{t(item.labelKey)}</AppChip>
          </button>
        ))}
      </div>

      {filteredDevices.length ? (
        <div className="space-y-2.5">
          {filteredDevices.map((device) => {
            const status = getValidationStatus(device) || device.status || 'unvalidated';
            const badgeTone = toBadgeStatus(status);
            const borderAccentClass =
              badgeTone === 'optimal'
                ? 'border-l-4 border-l-emerald-500'
                : badgeTone === 'warning'
                ? 'border-l-4 border-l-amber-500'
                : 'border-l-4 border-l-rose-500';
            return (
              <motion.div
                key={device.id}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                className="gpu-layer rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => onOpenDevice(device)}
                  className={`flex w-full items-center gap-3 rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3 text-left glass-inset transition-all hover:border-primary/40 cursor-pointer ${borderAccentClass}`}
                >
                  <AppIconTile size="md" tone="slate">
                    <Cpu className="h-4 w-4 text-foreground" />
                  </AppIconTile>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">{getDeviceName(device)}</p>
                    <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{getDeviceSerial(device)}</p>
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
      <span className="mb-0.5 font-mono text-[8px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="font-mono tabular-nums text-xs font-bold text-foreground">{value}</span>
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: string | number; tone: 'rose' | 'emerald' | 'cyan' }) {
  const styles = {
    rose: 'bg-rose-500/10 border-rose-500/20 text-rose-500',
    emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500',
    cyan: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-500',
  };
  return (
    <div className={cx('rounded-xl border p-2.5 text-center', styles[tone])}>
      <p className="font-mono text-[8px] font-bold uppercase tracking-wider opacity-80">{label}</p>
      <p className="mt-1 font-mono tabular-nums text-lg font-bold leading-none">{value}</p>
    </div>
  );
}

export function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-muted/10 p-8 text-center text-muted-foreground space-y-2">
      <div className="mx-auto flex justify-center text-muted-foreground/50">{icon}</div>
      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-foreground">{title}</p>
      {description ? <p className="text-xs text-muted-foreground leading-relaxed max-w-xs mx-auto">{description}</p> : null}
    </div>
  );
}
