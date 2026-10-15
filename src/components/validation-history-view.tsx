import { useMemo, useState } from 'react';
import { ArrowLeft, ClipboardCheck, History, Search } from 'lucide-react';
import { motion } from 'motion/react';
import type { DeviceItem, ValidatorValidationHistoryItem, ValidatorValidationHistoryPayload } from '../services/api';
import { formatRelativeDate, getDeviceName, getDeviceSerial, toBadgeStatus } from '../lib/validator-app';
import { useLocale } from '../lib/locale';
import { StatusBadge } from './status-badge';

type ValidationHistoryViewProps = {
  history?: ValidatorValidationHistoryPayload | null;
  isLoading?: boolean;
  onBack: () => void;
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

function formatApprovalStatus(value?: string | null) {
  const status = String(value || '').toLowerCase();
  if (status === 'ongoing_validated') return 'Approval Admin Region';
  if (status === 'pending_async') return 'Approval Superadmin';
  if (status === 'validated') return 'Approved';
  if (status === 'rejected_by_adminregion') return 'Rejected Admin Region';
  if (status === 'rejected_by_superadmin') return 'Rejected Superadmin';
  return status ? status.replace(/_/g, ' ') : 'Pending';
}

function actorName(...values: Array<string | null | undefined>) {
  const value = values.find((item) => item && !/^[0-9a-f-]{32,36}$/i.test(String(item)));
  return value || '-';
}

export function ValidationHistoryView({ history, isLoading = false, onBack, onOpenDevice }: ValidationHistoryViewProps) {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const searchKey = search.trim().toLowerCase();
  const items = history?.items || [];
  const summary = history?.summary;
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (!searchKey) return true;
      const device = getHistoryDevice(item);
      return [
        item.request_id,
        item.current_status,
        item.submitted_by_name,
        item.submitted_by_email,
        item.adminregion_actor_name,
        item.superadmin_actor_name,
        item.pop?.pop_name,
        item.pop?.pop_code,
        item.region?.region_name,
        device.id,
        device.device_id,
        device.device_code,
        device.device_name,
        device.serial_number,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(searchKey));
    });
  }, [items, searchKey]);

  return (
    <motion.main
      key="validation-history"
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-page-x app-page-bottom flex-1 space-y-5"
    >
      <section className="app-surface flex items-center gap-3.5 p-3 rounded-2xl glass-inset">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted/20 text-foreground hover:bg-muted/40 active:scale-95 transition-all"
          aria-label="Back"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <p className="app-label">{t('dashboard.mySubmissions')}</p>
          <h1 className="text-base font-bold tracking-tight text-foreground">Validation History</h1>
          <p className="font-mono text-[10px] text-muted-foreground">Submitted assets and current approval status.</p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
          <div className="rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3 glass-inset">
            <p className="font-mono text-[8px] font-bold uppercase tracking-wider text-muted-foreground">Submitted</p>
            <p className="mt-0.5 font-mono tabular-nums text-xl font-bold text-foreground">{summary?.submitted_total || 0}</p>
          </div>
        </div>
        <div className="rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
          <div className="rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3 glass-inset">
            <p className="font-mono text-[8px] font-bold uppercase tracking-wider text-muted-foreground">{t('dashboard.lastSubmit')}</p>
            <p className="mt-0.5 font-mono text-xs font-bold text-rose-500 truncate">{formatRelativeDate(summary?.last_submitted_at)}</p>
          </div>
        </div>
        <div className="rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
          <div className="rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3 glass-inset">
            <p className="font-mono text-[8px] font-bold uppercase tracking-wider text-muted-foreground">Admin Review</p>
            <p className="mt-0.5 font-mono tabular-nums text-xl font-bold text-foreground">{summary?.pending_adminregion_total || 0}</p>
          </div>
        </div>
        <div className="rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
          <div className="rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3 glass-inset">
            <p className="font-mono text-[8px] font-bold uppercase tracking-wider text-muted-foreground">Superadmin</p>
            <p className="mt-0.5 font-mono tabular-nums text-xl font-bold text-foreground">{summary?.pending_superadmin_total || 0}</p>
          </div>
        </div>
      </section>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('validation.searchPlaceholder')}
          className="w-full rounded-xl border border-border/60 bg-card py-2.5 pl-10 pr-3 font-mono text-xs font-semibold text-foreground shadow-2xs outline-none transition-all placeholder:text-muted-foreground focus:border-rose-500/50 focus:ring-2 focus:ring-rose-500/20"
        />
      </div>

      <section className="space-y-2.5">
        {isLoading ? (
          <div className="rounded-2xl border border-dashed border-border/60 bg-muted/10 py-8 text-center font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Loading history...
          </div>
        ) : filteredItems.length ? (
          filteredItems.map((item) => {
            const device = getHistoryDevice(item);
            return (
              <motion.div
                key={item.id}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                className="gpu-layer rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => onOpenDevice(device)}
                  className="w-full rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-3.5 text-left glass-inset hover:border-primary/40 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500">
                      <ClipboardCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate text-xs font-bold text-foreground">{getDeviceName(device)}</h2>
                          <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                            {getDeviceSerial(device)} • {formatRelativeDate(item.submitted_at || item.created_at)}
                          </p>
                        </div>
                        <StatusBadge type={toBadgeStatus(item.current_status)} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider text-rose-500">
                          {formatApprovalStatus(item.current_status)}
                        </span>
                        {item.pop?.pop_name ? (
                          <span className="rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider text-muted-foreground">
                            {item.pop.pop_name}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-1 font-mono text-[9px] text-muted-foreground">
                        <p className="truncate">Validator: <span className="font-semibold text-foreground">{actorName(item.submitted_by_name, item.submitted_by_email, item.submitted_by_user_code)}</span></p>
                        {item.adminregion_actor_name || item.adminregion_actor_email ? (
                          <p className="truncate">Adminregion: <span className="font-semibold text-foreground">{actorName(item.adminregion_actor_name, item.adminregion_actor_email, item.adminregion_actor_user_code)}</span>{item.adminregion_action_at ? ` • ${formatRelativeDate(item.adminregion_action_at)}` : ''}</p>
                        ) : null}
                        {item.superadmin_actor_name || item.superadmin_actor_email ? (
                          <p className="truncate">Superadmin: <span className="font-semibold text-foreground">{actorName(item.superadmin_actor_name, item.superadmin_actor_email, item.superadmin_actor_user_code)}</span>{item.superadmin_action_at ? ` • ${formatRelativeDate(item.superadmin_action_at)}` : ''}</p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </button>
              </motion.div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 bg-muted/10 py-10 text-muted-foreground">
            <History className="h-7 w-7 opacity-30" />
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider">{t('validation.emptyRecent')}</p>
          </div>
        )}
      </section>
    </motion.main>
  );
}
