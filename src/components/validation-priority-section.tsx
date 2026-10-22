import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Cpu, History, MapPin, Navigation, Search } from 'lucide-react';
import { readCurrentLocation, type EvidenceLocation } from '../lib/photo-evidence';
import { AnimatePresence, motion } from 'motion/react';
import type { DeviceItem, ValidatorValidationHistoryItem } from '../services/api';
import { useLocale } from '../lib/locale';
import {
  formatRelativeDate,
  getDeviceName,
  getDeviceSerial,
  getValidationStatus,
  hasValidCoordinates,
  openDeviceInMaps,
  toBadgeStatus,
} from '../lib/validator-app';
import {
  formatValidationLabel,
  getValidationTimestamp,
  isValidationQueueStatus,
  matchesValidationKeyword,
  VALIDATION_PAGE_SIZE,
} from '../lib/validation-priority';
import { StatusBadge } from './status-badge';

type ValidationPrioritySectionProps = {
  devices: DeviceItem[];
  validatorHistory?: ValidatorValidationHistoryItem[];
  onOpenAssets: () => void;
  onOpenDevice: (device: DeviceItem) => void;
};

function getHistoryDevice(item: ValidatorValidationHistoryItem): DeviceItem {
  return {
    ...(item.device || {}),
    id: item.entity_id,
    validation_status: item.current_status || item.device?.validation_status || 'unvalidated',
    updated_at: item.updated_at || item.device?.updated_at,
    created_at: item.created_at || item.device?.created_at,
  };
}

function matchesHistoryKeyword(item: ValidatorValidationHistoryItem, keyword: string) {
  if (!keyword) return true;
  const device = getHistoryDevice(item);
  return matchesValidationKeyword(device, keyword) ||
    [
      item.request_id,
      item.current_status,
      item.submitted_by_name,
      item.adminregion_actor_name,
      item.superadmin_actor_name,
      item.pop?.pop_name,
      item.pop?.pop_code,
      item.region?.region_name,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(keyword));
}

function latestHistoryByDevice(items: ValidatorValidationHistoryItem[]) {
  const rows = [...items].sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime());
  const map = new Map<string, ValidatorValidationHistoryItem>();
  rows.forEach((item) => {
    if (item.entity_id && !map.has(item.entity_id)) map.set(item.entity_id, item);
  });
  return map;
}

function actorName(...values: Array<string | null | undefined>) {
  const value = values.find((item) => item && !/^[0-9a-f-]{32,36}$/i.test(String(item)));
  return value || '-';
}

function calculateGpsDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistanceLabel(distanceKm: number) {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function ValidationPrioritySection({ devices, validatorHistory = [], onOpenAssets, onOpenDevice }: ValidationPrioritySectionProps) {
  const { t } = useLocale();
  const [activeQueueTab, setActiveQueueTab] = useState<'queue' | 'recent'>('queue');
  const [validationSearch, setValidationSearch] = useState('');
  const [queuePage, setQueuePage] = useState(1);
  const [recentPage, setRecentPage] = useState(1);
  const [gpsLocation, setGpsLocation] = useState<EvidenceLocation | null>(null);

  useEffect(() => {
    void readCurrentLocation().then(setGpsLocation).catch(() => null);
  }, []);

  const validationSearchKey = validationSearch.trim().toLowerCase();
  const latestHistoryMap = useMemo(() => latestHistoryByDevice(validatorHistory), [validatorHistory]);
  const queueDevices = useMemo(
    () => devices
      .filter((device) => {
        const latestHistory = latestHistoryMap.get(device.id);
        if (latestHistory && latestHistory.current_status !== 'rejected_by_adminregion') return false;
        return isValidationQueueStatus(getValidationStatus(device));
      })
      .filter((device) => matchesValidationKeyword(device, validationSearchKey)),
    [devices, latestHistoryMap, validationSearchKey]
  );
  const recentDevices = useMemo(
    () => validatorHistory
      .filter((item) => matchesHistoryKeyword(item, validationSearchKey))
      .sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime()),
    [validatorHistory, validationSearchKey]
  );

  const activeValidationTotal = activeQueueTab === 'queue' ? queueDevices.length : recentDevices.length;
  const activeValidationPage = activeQueueTab === 'queue' ? queuePage : recentPage;
  const activeValidationMaxPage = Math.max(1, Math.ceil(activeValidationTotal / VALIDATION_PAGE_SIZE));
  const paginatedQueueDevices = useMemo(
    () => queueDevices.slice((queuePage - 1) * VALIDATION_PAGE_SIZE, queuePage * VALIDATION_PAGE_SIZE),
    [queueDevices, queuePage]
  );
  const paginatedRecentItems = useMemo(
    () => recentDevices.slice((recentPage - 1) * VALIDATION_PAGE_SIZE, recentPage * VALIDATION_PAGE_SIZE),
    [recentDevices, recentPage]
  );

  useEffect(() => {
    setQueuePage(1);
    setRecentPage(1);
  }, [validationSearchKey]);

  useEffect(() => {
    setQueuePage((page) => Math.min(page, Math.max(1, Math.ceil(queueDevices.length / VALIDATION_PAGE_SIZE))));
  }, [queueDevices.length]);

  useEffect(() => {
    setRecentPage((page) => Math.min(page, Math.max(1, Math.ceil(recentDevices.length / VALIDATION_PAGE_SIZE))));
  }, [recentDevices.length]);

  const formatStatus = (status?: string | null) => {
    const normalized = String(status || 'unvalidated').toLowerCase();
    if (!normalized || normalized === 'unvalidated') return t('asset.statusUnvalidated');
    if (normalized === 'valid') return t('asset.statusValid');
    if (normalized === 'invalid') return t('status.critical');
    if (normalized === 'ongoing_validated') return 'Approval Admin Region';
    if (normalized === 'pending_async') return 'Approval Superadmin';
    if (normalized === 'validated') return t('asset.statusValid');
    if (normalized === 'rejected_by_adminregion') return 'Rejected Admin Region';
    if (normalized === 'rejected_by_superadmin') return 'Rejected Superadmin';
    if (normalized.includes('reject')) return t('asset.statusRejected');
    if (['draft', 'pending', 'pending_async'].includes(normalized)) return t('asset.statusPending');
    return formatValidationLabel(status);
  };

  return (
    <section className="space-y-3.5">
      <div className="flex flex-col gap-3 px-1">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{t('validation.priority')}</h2>
            <p className="font-mono text-[9px] text-muted-foreground/80 mt-0.5">{t('validation.qrOnly')}</p>
          </div>
          <button
            type="button"
            onClick={onOpenAssets}
            className="flex items-center gap-1 rounded-full border border-border/60 bg-muted/20 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:border-primary/40 active:scale-95 transition-all"
          >
            <span>{t('dashboard.assetOverview')}</span>
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>

        {/* Tab Switcher (Pill Dock) */}
        <div className="flex w-full rounded-xl border border-border/60 bg-muted/20 p-1">
          <button
            type="button"
            onClick={() => setActiveQueueTab('queue')}
            className={`flex-1 rounded-lg py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider transition-all ${
              activeQueueTab === 'queue'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('asset.statusQueue')} ({queueDevices.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveQueueTab('recent')}
            className={`flex-1 rounded-lg py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider transition-all ${
              activeQueueTab === 'recent'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('validation.recent')} ({recentDevices.length})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <input
            value={validationSearch}
            onChange={(event) => setValidationSearch(event.target.value)}
            placeholder={t('validation.searchPlaceholder')}
            className="w-full rounded-xl border border-border/60 bg-card py-2 pl-9 pr-3 text-xs font-semibold text-foreground shadow-2xs outline-none transition-all placeholder:text-muted-foreground focus:border-rose-500/50 focus:ring-2 focus:ring-rose-500/20"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <AnimatePresence mode="wait">
          {activeQueueTab === 'queue' ? (
            <motion.div
              key="queue"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className="space-y-2"
            >
              {paginatedQueueDevices.length > 0 ? (
                paginatedQueueDevices.map((device) => {
                  const badgeTone = toBadgeStatus(device.validation_status);
                  const borderAccentClass =
                    badgeTone === 'optimal'
                      ? 'border-l-4 border-l-emerald-500'
                      : badgeTone === 'warning'
                      ? 'border-l-4 border-l-amber-500'
                      : 'border-l-4 border-l-rose-500';

                  const deviceLat = Number(device.latitude);
                  const deviceLon = Number(device.longitude);
                  const hasCoords = hasValidCoordinates(device.latitude, device.longitude);
                  const distanceKm =
                    gpsLocation?.latitude && gpsLocation?.longitude && Number.isFinite(deviceLat) && Number.isFinite(deviceLon) && deviceLat !== 0
                      ? calculateGpsDistanceKm(gpsLocation.latitude, gpsLocation.longitude, deviceLat, deviceLon)
                      : null;

                  return (
                    <motion.div
                      key={device.id}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                      className="gpu-layer rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenDevice(device)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenDevice(device);
                          }
                        }}
                        className={`w-full rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3.5 text-left glass-inset hover:border-rose-500/40 cursor-pointer ${borderAccentClass}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 gap-3">
                            <div className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/20 text-rose-500 shrink-0">
                              <Cpu className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="truncate text-xs font-bold tracking-tight text-foreground">{getDeviceName(device)}</h3>
                              <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span className="max-w-[10rem] truncate font-mono text-[9px] text-muted-foreground">
                                  {getDeviceSerial(device)}
                                </span>
                                {distanceKm !== null ? (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[8px] font-bold text-cyan-500">
                                    <MapPin className="size-2.5" />
                                    {formatDistanceLabel(distanceKm)}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {hasCoords ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDeviceInMaps(device.latitude, device.longitude);
                                }}
                                className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan-500 dark:text-cyan-400 hover:bg-cyan-500/20 active:scale-95 transition-all shadow-xs cursor-pointer"
                                title="Open in Maps"
                              >
                                <Navigation className="size-2.5" />
                                <span>{t('validation.openMaps')}</span>
                              </button>
                            ) : null}
                            <StatusBadge type={badgeTone} />
                          </div>
                        </div>

                        <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-border/40 pt-2 text-xs">
                          <div className="space-y-0.5">
                            <p className="font-mono text-[8px] font-bold uppercase text-muted-foreground">Port Status</p>
                            <p className="font-mono tabular-nums text-[11px] font-semibold text-foreground">
                              {device.used_ports || 0} / {device.total_ports || 0}
                            </p>
                          </div>
                          <div className="space-y-0.5 text-right">
                            <p className="font-mono text-[8px] font-bold uppercase text-muted-foreground">Status</p>
                            <p className="truncate font-mono text-[10px] font-semibold text-rose-500 dark:text-rose-400">
                              {formatStatus(device.validation_status)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">
                  <CheckCircle2 className="size-6 text-muted-foreground/40" />
                  <p className="font-mono text-[10px] uppercase tracking-wider">{t('validation.emptyQueue')}</p>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="recent"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              className="space-y-2"
            >
              {paginatedRecentItems.length ? (
                paginatedRecentItems.map((item) => {
                  const historyDevice = getHistoryDevice(item);
                  const resolvedDevice = devices.find((d) => d.id === item.entity_id) || historyDevice;
                  const recentLat = resolvedDevice.latitude ?? historyDevice.latitude;
                  const recentLon = resolvedDevice.longitude ?? historyDevice.longitude;
                  const hasRecentCoords = hasValidCoordinates(recentLat, recentLon);
                  const badgeTone = toBadgeStatus(item.current_status);
                  const borderAccentClass =
                    badgeTone === 'optimal'
                      ? 'border-l-4 border-l-emerald-500'
                      : badgeTone === 'warning'
                      ? 'border-l-4 border-l-amber-500'
                      : 'border-l-4 border-l-rose-500';
                  return (
                    <motion.div
                      key={item.id}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                      className="gpu-layer rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenDevice(historyDevice)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenDevice(historyDevice);
                          }
                        }}
                        className={`flex w-full items-center gap-3 rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3 text-left glass-inset hover:border-primary/40 cursor-pointer ${borderAccentClass}`}
                      >
                        <div className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/20 text-muted-foreground shrink-0">
                          <History className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="truncate text-xs font-bold text-foreground">{getDeviceName(historyDevice)}</h4>
                          <p className="truncate font-mono text-[9px] text-muted-foreground">
                            {getDeviceSerial(historyDevice)} • {formatRelativeDate(item.submitted_at || item.created_at || getValidationTimestamp(historyDevice))}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[10px] font-semibold text-rose-500 dark:text-rose-400">
                            {formatStatus(item.current_status)}
                          </p>
                          <p className="truncate font-mono text-[9px] text-muted-foreground/80">
                            {item.adminregion_actor_name || item.adminregion_actor_email
                              ? `Admin: ${actorName(item.adminregion_actor_name, item.adminregion_actor_email, item.adminregion_actor_user_code)}`
                              : `Validator: ${actorName(item.submitted_by_name, item.submitted_by_email, item.submitted_by_user_code)}`}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <StatusBadge type={badgeTone} />
                          {hasRecentCoords ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeviceInMaps(recentLat, recentLon);
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan-500 dark:text-cyan-400 hover:bg-cyan-500/20 active:scale-95 transition-all shadow-xs cursor-pointer"
                              title="Open in Maps"
                            >
                              <Navigation className="size-2.5" />
                              <span>{t('validation.openMaps')}</span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">
                  <History className="size-6 text-muted-foreground/40" />
                  <p className="font-mono text-[10px] uppercase tracking-wider">{t('validation.emptyRecent')}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination Controls */}
        {activeValidationTotal > VALIDATION_PAGE_SIZE ? (
          <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3 py-1.5">
            <button
              type="button"
              disabled={activeValidationPage <= 1}
              onClick={() => activeQueueTab === 'queue' ? setQueuePage((page) => Math.max(1, page - 1)) : setRecentPage((page) => Math.max(1, page - 1))}
              className="flex size-7 items-center justify-center rounded-lg text-foreground hover:bg-muted disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="size-4" />
            </button>
            <p className="font-mono tabular-nums text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {activeValidationPage} / {activeValidationMaxPage} ({activeValidationTotal} Aset)
            </p>
            <button
              type="button"
              disabled={activeValidationPage >= activeValidationMaxPage}
              onClick={() => activeQueueTab === 'queue' ? setQueuePage((page) => Math.min(activeValidationMaxPage, page + 1)) : setRecentPage((page) => Math.min(activeValidationMaxPage, page + 1))}
              className="flex size-7 items-center justify-center rounded-lg text-foreground hover:bg-muted disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
