import { useEffect, useState, type ReactNode } from 'react';
import { Camera, CheckCircle2, ChevronRight, Search } from 'lucide-react';
import type { EvidenceLocation, EvidencePhotoResult } from '../lib/photo-evidence';
import { useLocale } from '../lib/locale';
import { AppIconTile, BottomSheet, cx } from './ui/app-ui';
import { EvidenceCameraView } from './evidence-camera-view';

export function formatPhotoTimestamp(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatLocationPreview(location?: EvidenceLocation | null, unavailableText = 'Coordinates are not available') {
  if (!location || location.latitude === null || location.longitude === null) return unavailableText;
  return `Lat ${location.latitude.toFixed(6)} | Long ${location.longitude.toFixed(6)}`;
}

function fileName(file: File | null | undefined, emptyText: string) {
  if (!file) return emptyText;
  return file.name.length > 28 ? `${file.name.slice(0, 24)}...` : file.name;
}

export function MiniSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder: string;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selected = options.find((option) => option.value === value) || null;
  const filteredOptions = options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setSearch('');
          setOpen(true);
        }}
        className="flex w-full items-center justify-between gap-3 rounded-[var(--app-radius-control)] border border-border/60 bg-card px-3.5 py-2.5 text-start text-xs font-semibold text-foreground shadow-2xs outline-none focus:border-ring focus:ring-2 focus:ring-ring"
      >
        <span className={selected ? 'line-clamp-1' : 'line-clamp-1 text-muted-foreground'}>{selected?.label || placeholder}</span>
        <ChevronRight className="h-4 w-4 rotate-90 text-muted-foreground" aria-hidden="true" />
      </button>

      <BottomSheet open={open} title={placeholder} eyebrow={t('validation.selectMaster')} onClose={() => setOpen(false)}>
        <div className="relative mb-3">
          <Search className="absolute start-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            type="search"
            name="master-search"
            aria-label={t('app.search')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`${t('app.search')}...`}
            className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card py-2 ps-9 pe-3 text-base font-semibold outline-none sm:text-xs focus:border-ring focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="space-y-1.5 pb-2 pe-1">
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 px-3.5 py-2.5 text-start text-xs font-semibold text-muted-foreground"
          >
            {placeholder}
          </button>
          {filteredOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-current={value === option.value || undefined}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={cx(
                'flex w-full items-center justify-between gap-3 rounded-[var(--app-radius-control)] px-3.5 py-2.5 text-start text-xs font-semibold transition-colors',
                value === option.value ? 'bg-primary text-primary-foreground' : 'border border-border/60 bg-card text-foreground hover:bg-muted/30'
              )}
            >
              <span>{option.label}</span>
              {value === option.value ? <CheckCircle2 className="h-4 w-4 text-white" aria-hidden="true" /> : null}
            </button>
          ))}
          {!filteredOptions.length ? (
            <div className="rounded-[var(--app-radius-control)] border border-dashed border-border/60 bg-muted/10 px-4 py-5 text-center text-xs text-muted-foreground">
              {t('asset.emptyDeviceFilter')}
            </div>
          ) : null}
        </div>
      </BottomSheet>
    </>
  );
}

export function FilePicker({
  label,
  file,
  capturedAt,
  location,
  deviceName,
  popName,
  onChange,
  onError,
}: {
  label: string;
  file: File | null;
  capturedAt?: string | null;
  location?: EvidenceLocation | null;
  deviceName: string;
  popName: string;
  onChange: (result: EvidencePhotoResult) => void;
  onError: (message: string) => void;
}) {
  const { t } = useLocale();
  const timestamp = formatPhotoTimestamp(capturedAt);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsCameraOpen(true)}
        className="block w-full rounded-[var(--app-radius-card)] border border-border/60 bg-card p-4 text-start shadow-liquid transition-[border-color,transform] hover:border-primary/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <AppIconTile size="md" tone="primary">
            <Camera className="h-5 w-5 text-primary" />
          </AppIconTile>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-foreground">{label}</p>
            <p className={cx('mt-0.5 truncate font-mono text-xs', file ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-muted-foreground')}>
              {fileName(file, t('validation.noPhoto'))}
            </p>
            {timestamp ? <p className="mt-0.5 text-xs font-medium text-primary">Timestamp: {timestamp}</p> : null}
            {file ? <p className="mt-0.5 text-xs font-medium text-muted-foreground">{formatLocationPreview(location, t('camera.locationUnavailable'))}</p> : null}
          </div>
          {file ? <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" /> : null}
        </div>
        {previewUrl ? (
          <div className="mt-3 overflow-hidden rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20">
            <img src={previewUrl} alt={`Preview ${label}`} className="aspect-[4/3] w-full object-cover" />
            <div className="flex items-center justify-between gap-3 bg-card px-3 py-2 border-t border-border/40">
              <p className="text-xs font-medium text-muted-foreground">{t('camera.evidence')}</p>
              <span className="text-xs font-medium text-primary">{t('camera.capture')}</span>
            </div>
          </div>
        ) : null}
      </button>

      {isCameraOpen ? (
        <EvidenceCameraView
          label={label}
          deviceName={deviceName}
          popName={popName}
          onCapture={(result) => {
            setIsCameraOpen(false);
            onChange(result);
          }}
          onCancel={() => setIsCameraOpen(false)}
          onError={(message) => {
            setIsCameraOpen(false);
            onError(message);
          }}
        />
      ) : null}
    </>
  );
}

export function PortOptionButton({
  label,
  value,
  selected,
  tone = 'slate',
  onClick,
}: {
  label: string;
  value: string;
  selected: boolean;
  tone?: 'slate' | 'emerald' | 'amber' | 'rose';
  onClick: () => void;
}) {
  const toneMap = {
    slate: 'border-border/60 text-foreground',
    emerald: 'border-emerald-500/50 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10',
    amber: 'border-amber-500/50 text-amber-700 dark:text-amber-400 bg-amber-500/10',
    rose: 'border-rose-500/50 text-rose-600 dark:text-rose-400 bg-rose-500/10',
  };

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        'rounded-[var(--app-radius-control)] border px-3 py-2 text-center text-xs font-semibold transition-colors active:scale-[0.96]',
        selected ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20' : toneMap[tone]
      )}
    >
      <span>{label}</span>
    </button>
  );
}

export function StepPill({
  step,
  label,
  active,
  done,
  completed,
  onClick,
}: {
  step?: string;
  label: string;
  active: boolean;
  done?: boolean;
  completed?: boolean;
  onClick: () => void;
}) {
  const { t } = useLocale();
  const isDone = Boolean(done || completed);
  return (
    <button
      type="button"
      aria-current={active ? 'step' : undefined}
      onClick={onClick}
      className={cx(
        'flex items-center gap-1.5 rounded-[var(--app-radius-control)] border px-3 py-1.5 text-xs font-medium transition-[color,background-color,border-color] active:scale-[0.96] shrink-0',
        active
          ? 'border-primary bg-primary text-primary-foreground shadow-xs'
          : isDone
          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/40'
      )}
    >
      {step ? <span>{step} •</span> : null}
      <span>{label}</span>
      {isDone ? <span className="sr-only">({t('validation.stepCompleted')})</span> : null}
    </button>
  );
}

export function InputGroup({ label, children }: { label: string; children: ReactNode }) {
  // Wrapping label: names the single control inside without threading ids through every field.
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function PortMetric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 p-2.5 text-center">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="font-mono tabular-nums text-sm font-bold text-foreground mt-0.5">{value}</p>
    </div>
  );
}

export function ReviewMetric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex items-center justify-between rounded-[var(--app-radius-control)] border border-border/60 bg-card p-3">
      <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="font-mono tabular-nums text-xs font-bold text-foreground">{value}</span>
    </div>
  );
}
