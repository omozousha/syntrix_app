import React, { useEffect, useMemo, useState } from 'react';
import { Preferences } from '@capacitor/preferences';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Cpu, FileCheck2, Loader2, LocateFixed, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  api,
  type CustomerItem,
  type DeviceItem,
  type DevicePortItem,
  type InstallationTypeItem,
  type OdpTypeItem,
  type PopItem,
  type SplitterProfileItem,
} from '../services/api';
import { scrollToScreenTop } from '../lib/scroll';
import { APP_STATE_KEYS, getDeviceName, getDeviceSerial, getPopName } from '../lib/validator-app';
import { readCurrentLocation, type EvidenceLocation } from '../lib/photo-evidence';
import { useLocale, type LocaleKey } from '../lib/locale';
import { ActivityDialog, type ActivityDialogTone } from './ui/activity-dialog';
import { useEscapeKey, useFocusTrap } from './ui/app-ui';
import { AppLoader } from './app-loader';
import { FilePicker, InputGroup, MiniSelect, PortMetric, ReviewMetric, StepPill, formatLocationPreview } from './validation-form-parts';
import { fileToBase64, isNetworkConnected, saveOfflineValidationItem, type OfflinePhotoEntry } from '../lib/offline-storage';

type ValidationFormProps = {
  deviceName: string;
  accessToken: string;
  device?: DeviceItem | null;
  pop?: PopItem | null;
  onClose: () => void;
  onSubmitted?: (device: DeviceItem) => void;
};

type StepKey = 'identity' | 'initial_photos' | 'condition' | 'ports' | 'review';
type PhotoKey = 'overall_near' | 'overall_far_pole' | 'inside_closeup' | 'side_views';
type ConditionKey = 'box_odp' | 'label_odp' | 'cleanliness' | 'pigtail_adapter' | 'cable_neatness';
type AttachmentRef = { id?: string | null; attachment_id?: string | null; name?: string | null };
type PhotoDraft = { file: File | null; capturedAt: string | null; location: EvidenceLocation | null };
type ConditionDraft = { condition: string; note: string; photo: File | null; photoCapturedAt: string | null; photoLocation: EvidenceLocation | null };
type PortDraft = { status: string; attenuation: string; customer_id: string; ont_device_id: string; notes: string };
type GenericFieldKey = 'splitter_ratio' | 'total_ports' | 'used_ports' | 'capacity_core' | 'used_core' | 'management_ip' | 'serial_number';
type GenericTechnicalDraft = Record<GenericFieldKey, string>;
type GenericValidationConfig = {
  title: string;
  description: string;
  fields: Array<{ key: GenericFieldKey; label: string; numeric?: boolean }>;
};
type PersistedValidationDraft = {
  activeStep?: StepKey;
  findings?: string;
  identity?: {
    deviceNameNew?: string;
    odpType?: string;
    installationType?: string;
    splitterRatio?: string;
    totalPortsActual?: string;
    deviceStatus?: string;
    longitude?: string;
    latitude?: string;
  };
  conditions?: Partial<Record<ConditionKey, { condition?: string; note?: string }>>;
  portDrafts?: Record<string, PortDraft>;
  savedAt?: string;
};

const STEPS: Array<{ key: StepKey }> = [
  { key: 'identity' },
  { key: 'initial_photos' },
  { key: 'condition' },
  { key: 'ports' },
  { key: 'review' },
];

const PHOTO_ITEMS: Array<{ key: PhotoKey; labelKey: LocaleKey }> = [
  { key: 'overall_near', labelKey: 'validation.photoOverallNear' },
  { key: 'overall_far_pole', labelKey: 'validation.photoOverallFar' },
  { key: 'inside_closeup', labelKey: 'validation.photoInside' },
  { key: 'side_views', labelKey: 'validation.photoSideViews' },
];

const CONDITION_ITEMS: Array<{ key: ConditionKey; labelKey: LocaleKey; options: string[] }> = [
  { key: 'box_odp', labelKey: 'validation.conditionBox', options: ['Baik', 'Rusak'] },
  { key: 'label_odp', labelKey: 'validation.conditionLabel', options: ['Baik', 'Rusak'] },
  { key: 'cleanliness', labelKey: 'validation.conditionCleanliness', options: ['Bersih', 'Kotor'] },
  { key: 'pigtail_adapter', labelKey: 'validation.conditionPigtail', options: ['Lengkap', 'Tidak lengkap'] },
  { key: 'cable_neatness', labelKey: 'validation.conditionCable', options: ['Rapi', 'Tidak rapi'] },
];

const GOOD_CONDITIONS = new Set(['Baik', 'Bersih', 'Lengkap', 'Rapi']);
const PORT_STATUSES = ['idle', 'used', 'rusak'];

// Existing rows may still carry legacy statuses (reserved/down/maintenance).
function normalizePortStatus(status?: string | null) {
  const value = String(status || '').toLowerCase();
  if (value === 'used') return 'used';
  if (value === 'reserved' || value === 'down' || value === 'maintenance') return 'rusak';
  return 'idle';
}
const DEVICE_STATUSES = ['draft', 'installed', 'active', 'inactive', 'maintenance', 'retired'];

function emptyPhotos() {
  return PHOTO_ITEMS.reduce<Record<PhotoKey, PhotoDraft>>((acc, item) => {
    acc[item.key] = { file: null, capturedAt: null, location: null };
    return acc;
  }, {} as Record<PhotoKey, PhotoDraft>);
}

function emptyConditions() {
  return CONDITION_ITEMS.reduce<Record<ConditionKey, ConditionDraft>>((acc, item) => {
    acc[item.key] = { condition: '', note: '', photo: null, photoCapturedAt: null, photoLocation: null };
    return acc;
  }, {} as Record<ConditionKey, ConditionDraft>);
}

function nullIfEmpty(value?: string | null) {
  const text = String(value || '').trim();
  return text ? text : null;
}

function normalizeTotalPorts(value: string, fallback: number) {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed > 0) return Math.min(parsed, 64);
  return Math.max(1, Math.min(Number(fallback) || 8, 64));
}

function buildPortIndexes(totalPorts: number) {
  return Array.from({ length: totalPorts }, (_, index) => index + 1);
}

function isGoodCondition(value?: string | null) {
  return GOOD_CONDITIONS.has(String(value || ''));
}

function locationSnapshot(location?: EvidenceLocation | null) {
  if (!location || location.latitude === null || location.longitude === null) return null;
  return {
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy_m: location.accuracy,
    format: 'decimal_degree',
  };
}

function toNumberOrNull(value: string) {
  const text = value.trim();
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function coordinateDraft(value?: string | number | null) {
  if (value === null || value === undefined) return '';
  return String(value);
}

function isValidLongitude(value: string) {
  if (!value.trim()) return true;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= -180 && parsed <= 180;
}

function isValidLatitude(value: string) {
  if (!value.trim()) return true;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= -90 && parsed <= 90;
}

function customerLabel(customer: CustomerItem) {
  return [customer.customer_name, customer.customer_number].filter(Boolean).join(' - ') || 'Customer tidak tersedia';
}

function ontLabel(device: DeviceItem) {
  return [device.device_name, device.serial_number || device.device_id].filter(Boolean).join(' - ') || 'ONT tidak tersedia';
}

function buildDefaultPortDrafts(ports: DevicePortItem[], totalPorts: number) {
  return buildPortIndexes(totalPorts).reduce<Record<string, PortDraft>>((acc, portIndex) => {
    const existing = ports.find((port) => Number(port.port_index) === portIndex);
    acc[String(portIndex)] = {
      status: normalizePortStatus(existing?.status),
      attenuation: '',
      customer_id: existing?.customer_id || '',
      ont_device_id: existing?.ont_device_id || '',
      notes: existing?.notes || '',
    };
    return acc;
  }, {});
}

function summaryPorts(portDrafts: Record<string, PortDraft>) {
  const rows = Object.values(portDrafts);
  const total = rows.length;
  const used = rows.filter((item) => item.status === 'used').length;
  const broken = rows.filter((item) => item.status === 'rusak').length;
  return {
    total,
    used,
    broken,
    idle: Math.max(0, total - used - broken),
    empty: Math.max(0, total - used - broken),
  };
}

function buildLegacyChecklist(conditions: Record<ConditionKey, ConditionDraft>, portDrafts: Record<string, PortDraft>) {
  const hasDownPort = Object.values(portDrafts).some((port) => port.status === 'rusak');
  return {
    physical_ok: isGoodCondition(conditions.box_odp.condition) && isGoodCondition(conditions.cleanliness.condition),
    splitter_ok: isGoodCondition(conditions.pigtail_adapter.condition),
    port_mapping_ok: !hasDownPort,
    qr_label_ok: isGoodCondition(conditions.label_odp.condition),
    label_ok: isGoodCondition(conditions.label_odp.condition) && isGoodCondition(conditions.cable_neatness.condition),
  };
}

function draftKey(deviceId: string) {
  return `${APP_STATE_KEYS.validationDraftPrefix}:${deviceId}`;
}

function getOldDeviceName(device?: DeviceItem | null) {
  if (!device) return '-';
  return String(device.device_name || getDeviceName(device) || device.id || '-');
}

function getValidationPopName(pop?: PopItem | null) {
  return pop ? getPopName(pop) : 'POP belum tersedia';
}

function normalizeNewDeviceNameDraft(value: string | undefined, oldDeviceName: string) {
  const text = String(value || '').trim();
  return text && text !== oldDeviceName.trim() ? text : '';
}

function serializeConditions(conditions: Record<ConditionKey, ConditionDraft>) {
  return CONDITION_ITEMS.reduce<PersistedValidationDraft['conditions']>((acc, item) => {
    acc[item.key] = {
      condition: conditions[item.key].condition,
      note: conditions[item.key].note,
    };
    return acc;
  }, {});
}

function mergePersistedConditions(base: Record<ConditionKey, ConditionDraft>, persisted?: PersistedValidationDraft['conditions']) {
  if (!persisted) return base;
  const next = { ...base };
  for (const item of CONDITION_ITEMS) {
    next[item.key] = {
      ...next[item.key],
      condition: persisted[item.key]?.condition || '',
      note: persisted[item.key]?.note || '',
    };
  }
  return next;
}

function getValidationDeviceType(device?: DeviceItem | null) {
  return String(device?.device_type_key || device?.asset_group || 'DEVICE').trim().toUpperCase() || 'DEVICE';
}

function emptyGenericTechnicalDraft(): GenericTechnicalDraft {
  return {
    splitter_ratio: '',
    total_ports: '',
    used_ports: '',
    capacity_core: '',
    used_core: '',
    management_ip: '',
    serial_number: '',
  };
}

function getGenericValidationConfig(deviceType: string): GenericValidationConfig {
  const type = String(deviceType || 'DEVICE').toUpperCase();
  const commonPortFields: GenericValidationConfig['fields'] = [
    { key: 'total_ports', label: 'Total port aktual', numeric: true },
    { key: 'used_ports', label: 'Port terpakai aktual', numeric: true },
  ];

  if (type === 'ODC') {
    return {
      title: 'Validasi ODC',
      description: 'Cek identitas, kapasitas port, core, dan splitter ODC.',
      fields: [
        { key: 'splitter_ratio', label: 'Splitter ratio' },
        ...commonPortFields,
        { key: 'capacity_core', label: 'Kapasitas core', numeric: true },
        { key: 'used_core', label: 'Core terpakai', numeric: true },
      ],
    };
  }

  if (type === 'CABLE') {
    return {
      title: 'Validasi Cable',
      description: 'Cek status, lokasi, kapasitas core, dan kondisi fisik kabel.',
      fields: [
        { key: 'capacity_core', label: 'Kapasitas core', numeric: true },
        { key: 'used_core', label: 'Core terpakai', numeric: true },
      ],
    };
  }

  if (['OLT', 'SWITCH', 'ROUTER'].includes(type)) {
    return {
      title: `Validasi ${type}`,
      description: 'Cek status, lokasi, management IP, dan kapasitas port perangkat.',
      fields: [
        { key: 'management_ip', label: 'Management IP' },
        ...commonPortFields,
      ],
    };
  }

  if (type === 'ONT') {
    return {
      title: 'Validasi ONT',
      description: 'Cek status, lokasi, serial number, dan kapasitas port ONT.',
      fields: [
        { key: 'serial_number', label: 'Serial number' },
        ...commonPortFields,
      ],
    };
  }

  return {
    title: `Validasi ${type || 'Device'}`,
    description: 'Cek status, lokasi, dan evidence perangkat.',
    fields: [],
  };
}

function hydrateGenericTechnicalDraft(device?: DeviceItem | null): GenericTechnicalDraft {
  return {
    ...emptyGenericTechnicalDraft(),
    splitter_ratio: String(device?.splitter_ratio || ''),
    total_ports: String(device?.total_ports || ''),
    used_ports: String(device?.used_ports || ''),
    capacity_core: String(device?.capacity_core || ''),
    used_core: String(device?.used_core || ''),
    management_ip: String(device?.management_ip || ''),
    serial_number: String(device?.serial_number || ''),
  };
}

function normalizeGenericTechnicalPayload(
  fields: GenericValidationConfig['fields'],
  technical: GenericTechnicalDraft,
) {
  return fields.reduce<Record<string, string | number | null>>((acc, field) => {
    const raw = technical[field.key] || '';
    acc[field.key] = field.numeric ? toNumberOrNull(raw) : nullIfEmpty(raw);
    return acc;
  }, {});
}

function ValidationFormRegistry(props: ValidationFormProps) {
  const deviceType = getValidationDeviceType(props.device);
  if (deviceType === 'ODP') {
    return <OdpValidationForm {...props} />;
  }

  return <GenericDeviceValidationForm {...props} deviceType={deviceType} />;
}

export const ValidationForm = ValidationFormRegistry;

function GenericDeviceValidationForm({
  deviceName,
  accessToken,
  device,
  pop,
  onClose,
  onSubmitted,
  deviceType,
}: ValidationFormProps & { deviceType: string }) {
  const { t } = useLocale();
  const config = useMemo(() => getGenericValidationConfig(deviceType), [deviceType]);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');
  const [error, setError] = useState('');
  const [findings, setFindings] = useState('');
  const [submittedDevice, setSubmittedDevice] = useState<DeviceItem | null>(null);
  const [dialog, setDialog] = useState<{ open: boolean; tone: ActivityDialogTone; title: string; description?: string }>({
    open: false,
    tone: 'info',
    title: '',
  });
  const [general, setGeneral] = useState({
    deviceStatus: String(device?.status || 'installed'),
    address: String(device?.address || ''),
    longitude: coordinateDraft(device?.longitude),
    latitude: coordinateDraft(device?.latitude),
  });
  const [technical, setTechnical] = useState<GenericTechnicalDraft>(() => hydrateGenericTechnicalDraft(device));
  const [photo, setPhoto] = useState<PhotoDraft>({ file: null, capturedAt: null, location: null });

  useEffect(() => {
    setError('');
    setFindings('');
    setPhoto({ file: null, capturedAt: null, location: null });
    setGeneral({
      deviceStatus: String(device?.status || 'installed'),
      address: String(device?.address || ''),
      longitude: coordinateDraft(device?.longitude),
      latitude: coordinateDraft(device?.latitude),
    });
    setTechnical(hydrateGenericTechnicalDraft(device));
  }, [device]);

  const issue = useMemo(() => {
    if (!device) return 'Device belum dipilih. Mulai validasi dari scan QR device.';
    if (!general.deviceStatus.trim()) return 'Status device wajib diisi.';
    if (!isValidLongitude(general.longitude || '')) return t('validation.longitudeInvalid');
    if (!isValidLatitude(general.latitude || '')) return t('validation.latitudeInvalid');
    if (!photo.file) return 'Evidence foto perangkat wajib diambil.';
    for (const field of config.fields) {
      const value = technical[field.key] || '';
      if (field.numeric && value.trim() && !Number.isFinite(Number(value))) {
        return `${field.label} harus berupa angka.`;
      }
    }
    return '';
  }, [config.fields, device, general, photo.file, t, technical]);

  const showDialog = (tone: ActivityDialogTone, title: string, description?: string) => {
    setDialog({ open: true, tone, title, description });
  };

  const closeDialog = () => {
    const nextSubmittedDevice = submittedDevice;
    setDialog((prev) => ({ ...prev, open: false }));
    setSubmittedDevice(null);
    if (dialog.tone === 'success' && nextSubmittedDevice) {
      onSubmitted?.(nextSubmittedDevice);
    }
  };

  async function handleSubmit() {
    if (issue) {
      setError(issue);
      showDialog('warning', t('validation.validationIncomplete'), issue);
      return;
    }
    if (!device) return;

    setSubmitting(true);
    setError('');
    try {
      setSubmitStatus(t('validation.uploadInitial'));
      let attachment: AttachmentRef | undefined;
      const evidenceAttachments: AttachmentRef[] = [];
      if (photo.file) {
        const uploaded = await api.uploadAttachment(accessToken, photo.file, { entity_id: device.id });
        attachment = { id: uploaded.data.id, attachment_id: uploaded.data.attachment_id, name: uploaded.data.original_name };
        evidenceAttachments.push(attachment);
      }

      const technicalPayload = normalizeGenericTechnicalPayload(config.fields, technical);
      const fieldLongitude = toNumberOrNull(general.longitude || '');
      const fieldLatitude = toNumberOrNull(general.latitude || '');
      const payload = {
        entity_id: device.id,
        checklist: {
          device_identity: true,
          technical_summary: true,
          evidence_photo: true,
        },
        finding_note: nullIfEmpty(findings),
        evidence_attachments: evidenceAttachments,
        payload_snapshot: {
          source: 'mobile-validator',
          field_validation_type: deviceType,
          device: {
            id: device.id,
            device_type_key: deviceType,
            status: nullIfEmpty(general.deviceStatus),
            address: nullIfEmpty(general.address),
            longitude: fieldLongitude,
            latitude: fieldLatitude,
            ...technicalPayload,
          },
          general_validation: {
            device_name: getDeviceName(device),
            device_status: nullIfEmpty(general.deviceStatus),
            address: nullIfEmpty(general.address),
            longitude: fieldLongitude,
            latitude: fieldLatitude,
          },
          technical_validation: technicalPayload,
          field_validation: {
            validation_date: new Date().toISOString().slice(0, 10),
            validation_status: 'valid',
            inventory_id: device.device_id || null,
            old_device_name: getDeviceName(device),
            new_device_name: null,
            device_type_key: deviceType,
            device_status: nullIfEmpty(general.deviceStatus),
            pop_id: device.pop_id || null,
            pop_name: pop ? getPopName(pop) : null,
            address: nullIfEmpty(general.address),
            longitude: fieldLongitude,
            latitude: fieldLatitude,
            ...technicalPayload,
          },
          field_inspection: {
            initial_photos: {
              general_device: {
                label: `Evidence ${deviceType}`,
                captured_at: photo.capturedAt,
                location: locationSnapshot(photo.location),
                ...(attachment ? { attachment } : {}),
              },
            },
            condition_checks: {
              general_device: {
                label: `Kondisi ${deviceType}`,
                condition: 'Baik',
                note: nullIfEmpty(findings),
                captured_at: photo.capturedAt,
                location: locationSnapshot(photo.location),
                ...(attachment ? { attachment } : {}),
              },
            },
          },
        },
      };

      setSubmitStatus(t('validation.requestSending'));
      await api.submitValidation(accessToken, payload);
      setSubmittedDevice(device);
      showDialog('success', t('validation.submitSuccess'), t('validation.submitDescription'));
    } catch (err) {
      const message = (err as Error).message || t('validation.submitFailed');
      setError(message);
      showDialog('error', t('validation.submitFailedTitle'), message);
    } finally {
      setSubmitting(false);
      setSubmitStatus('');
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-page-x app-page-bottom flex-1 pt-[calc(var(--safe-area-top)+0.85rem)]"
    >
      <div className="mb-5 flex items-center justify-between">
        <button type="button" onClick={onClose} aria-label={t('about.close')} className="flex h-11 w-11 items-center justify-center rounded-[var(--app-radius-control)] border border-border/60 bg-card shadow-neumorphic-light">
          <X className="h-5 w-5 text-foreground" aria-hidden="true" />
        </button>
        <div className="text-center">
          <p className="text-xs font-semibold text-muted-foreground">FIELD VALIDATION</p>
          <h2 className="text-base font-semibold text-foreground">{config.title}</h2>
        </div>
        <div className="w-11" />
      </div>

      <section className="mb-4 rounded-[var(--app-radius-card)] border border-primary/20 bg-primary p-5 text-primary-foreground shadow-liquid">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--app-radius-control)] bg-white/15">
            <Cpu className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-primary-foreground">{deviceType}</p>
            <h3 className="truncate text-lg font-semibold">{device ? getDeviceName(device) : deviceName}</h3>
            <p className="truncate text-xs font-bold text-primary-foreground">{config.description}</p>
          </div>
        </div>
      </section>

      {error ? (
        <div role="alert" className="mb-4 rounded-[var(--app-radius-control)] border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700">
          <div className="flex gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        </div>
      ) : null}

      <div className="space-y-4">
        <section className="rounded-[var(--app-radius-card)] border border-border/60 bg-card p-4 shadow-liquid">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">General Information</p>
          <div className="space-y-3">
            <InputGroup label="Status device">
              <MiniSelect
                value={general.deviceStatus}
                onChange={(value) => setGeneral((prev) => ({ ...prev, deviceStatus: value }))}
                options={DEVICE_STATUSES.map((status) => ({ value: status, label: status }))}
                placeholder="Pilih status"
              />
            </InputGroup>
            <InputGroup label="Alamat / catatan lokasi">
              <textarea
                value={general.address}
                onChange={(event) => setGeneral((prev) => ({ ...prev, address: event.target.value }))}
                rows={3}
                className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-bold text-foreground outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring"
              />
            </InputGroup>
            <div className="grid grid-cols-2 gap-3">
              <InputGroup label="Longitude">
                <input
                  value={general.longitude}
                  onChange={(event) => setGeneral((prev) => ({ ...prev, longitude: event.target.value }))}
                  inputMode="decimal"
                  className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-semibold text-foreground outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring"
                />
              </InputGroup>
              <InputGroup label="Latitude">
                <input
                  value={general.latitude}
                  onChange={(event) => setGeneral((prev) => ({ ...prev, latitude: event.target.value }))}
                  inputMode="decimal"
                  className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-semibold text-foreground outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring"
                />
              </InputGroup>
            </div>
          </div>
        </section>

        {config.fields.length ? (
          <section className="rounded-[var(--app-radius-card)] border border-border/60 bg-card p-4 shadow-liquid">
            <p className="mb-3 text-xs font-semibold text-muted-foreground">Technical Information</p>
            <div className="space-y-3">
              {config.fields.map((field) => (
                <React.Fragment key={field.key}>
                  <InputGroup label={field.label}>
                    <input
                      value={technical[field.key]}
                      onChange={(event) => setTechnical((prev) => ({ ...prev, [field.key]: event.target.value }))}
                      inputMode={field.numeric ? 'numeric' : 'text'}
                      className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-semibold text-foreground outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring"
                    />
                  </InputGroup>
                </React.Fragment>
              ))}
            </div>
          </section>
        ) : null}

        <section className="rounded-[var(--app-radius-card)] border border-border/60 bg-card p-4 shadow-liquid">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">Evidence</p>
          <FilePicker
            label={`Foto evidence ${deviceType}`}
            file={photo.file}
            capturedAt={photo.capturedAt}
            location={photo.location}
            deviceName={device ? getDeviceName(device) : deviceName}
            popName={pop ? getPopName(pop) : 'POP'}
            onChange={(result) => setPhoto({ file: result.file, capturedAt: result.capturedAt, location: result.location })}
            onError={(message) => {
              setError(message);
              showDialog('error', t('validation.evidenceFailed'), message);
            }}
          />
        </section>

        <section className="rounded-[var(--app-radius-card)] border border-border/60 bg-card p-4 shadow-liquid">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">Review</p>
          <div className="grid grid-cols-2 gap-2">
            <ReviewMetric label="Device type" value={deviceType} />
            <ReviewMetric label="Status" value={general.deviceStatus || '-'} />
            <ReviewMetric label="Evidence" value={photo.file ? '1 foto' : 'Belum ada'} />
            <ReviewMetric label="Field teknis" value={String(config.fields.length)} />
          </div>
          <InputGroup label="Catatan temuan">
            <textarea
              value={findings}
              onChange={(event) => setFindings(event.target.value)}
              rows={4}
              className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-bold text-foreground outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring"
            />
          </InputGroup>
        </section>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-[var(--app-radius-control)] bg-primary px-4 py-4 text-xs font-semibold text-primary-foreground shadow-liquid disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
          {submitting ? submitStatus || t('validation.submitting') : t('validation.submitRequest')}
        </button>
      </div>

      <ActivityDialog
        open={dialog.open}
        tone={dialog.tone}
        title={dialog.title}
        description={dialog.description}
        onClose={closeDialog}
      />
    </motion.div>
  );
}

function OdpValidationForm({ deviceName, accessToken, device, pop, onClose, onSubmitted }: ValidationFormProps) {
  const { t } = useLocale();
  const [activeStep, setActiveStep] = useState<StepKey>('identity');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');
  const [error, setError] = useState('');
  const [devicePorts, setDevicePorts] = useState<DevicePortItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [ontDevices, setOntDevices] = useState<DeviceItem[]>([]);
  const [odpTypes, setOdpTypes] = useState<OdpTypeItem[]>([]);
  const [installationTypes, setInstallationTypes] = useState<InstallationTypeItem[]>([]);
  const [splitterProfiles, setSplitterProfiles] = useState<SplitterProfileItem[]>([]);
  const [findings, setFindings] = useState('');
  const [locating, setLocating] = useState(false);
  const [identity, setIdentity] = useState({
    deviceNameNew: '',
    odpType: '',
    installationType: '',
    splitterRatio: String(device?.splitter_ratio || ''),
    totalPortsActual: String(device?.total_ports || 8),
    deviceStatus: String(device?.status || 'installed'),
    longitude: coordinateDraft(device?.longitude),
    latitude: coordinateDraft(device?.latitude),
  });
  const [photos, setPhotos] = useState(emptyPhotos);
  const [conditions, setConditions] = useState(emptyConditions);
  const [portDrafts, setPortDrafts] = useState<Record<string, PortDraft>>({});
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [submittedDevice, setSubmittedDevice] = useState<DeviceItem | null>(null);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  useEscapeKey(() => setCloseConfirmOpen(false), closeConfirmOpen);
  const closeConfirmRef = useFocusTrap<HTMLDivElement>(closeConfirmOpen);
  const [dialog, setDialog] = useState<{ open: boolean; tone: ActivityDialogTone; title: string; description?: string }>({
    open: false,
    tone: 'info',
    title: '',
  });

  const fallbackTotalPorts = Number(device?.total_ports || 8);
  const totalPortsActual = normalizeTotalPorts(identity.totalPortsActual, fallbackTotalPorts);
  const portIndexes = useMemo(() => buildPortIndexes(totalPortsActual), [totalPortsActual]);
  const portSummary = useMemo(() => summaryPorts(portDrafts), [portDrafts]);

  useEffect(() => {
    if (!device) return;
    setDraftHydrated(false);
    setDraftRestored(false);
    setFindings('');
    setPhotos(emptyPhotos());
    setConditions(emptyConditions());
    setIdentity({
      deviceNameNew: '',
      odpType: String(device.odp_type || ''),
      installationType: String(device.installation_type || ''),
      splitterRatio: String(device.splitter_ratio || ''),
      totalPortsActual: String(device.total_ports || 8),
      deviceStatus: String(device.status || 'installed'),
      longitude: coordinateDraft(device.longitude),
      latitude: coordinateDraft(device.latitude),
    });
  }, [device]);

  useEffect(() => {
    if (!device?.id) return;
    let cancelled = false;
    async function loadFormData() {
      setLoading(true);
      setError('');
      try {
        const [portResult, customerResult, ontResult, odpTypeResult, installationTypeResult, splitterResult] = await Promise.all([
          api.listDevicePorts(accessToken, { device_id: device.id }),
          api.listCustomers(accessToken, { region_id: device.region_id, without_odp_port: true, limit: 500 }),
          api.listOntDevices(accessToken, { region_id: device.region_id, pop_id: device.pop_id }),
          api.listOdpTypes(accessToken),
          api.listInstallationTypes(accessToken),
          api.listSplitterProfiles(accessToken),
        ]);
        // Customers already on this ODP's ports are excluded from the
        // candidate list; load them back so current assignments stay visible.
        const assignedCustomerIds = Array.from(new Set(portResult.rows.map((port) => port.customer_id).filter(Boolean))) as string[];
        const assignedResult = assignedCustomerIds.length
          ? await api.listCustomers(accessToken, { region_id: device.region_id, ids: assignedCustomerIds, limit: assignedCustomerIds.length })
          : { rows: [] as CustomerItem[] };
        if (cancelled) return;
        const customerById = new Map<string, CustomerItem>();
        [...assignedResult.rows, ...customerResult.rows].forEach((item) => customerById.set(item.id, item));
        setDevicePorts(portResult.rows);
        setCustomers([...customerById.values()]);
        setOntDevices(ontResult.rows.filter((item) => !device.pop_id || item.pop_id === device.pop_id));
        setOdpTypes(odpTypeResult.rows);
        setInstallationTypes(installationTypeResult.rows);
        setSplitterProfiles(splitterResult.rows);
        const total = normalizeTotalPorts(String(device.total_ports || portResult.rows.length || 8), Number(device.total_ports || 8));
        const defaultPorts = buildDefaultPortDrafts(portResult.rows, total);
        const oldDeviceName = getOldDeviceName(device);
        const defaultIdentity = {
          deviceNameNew: '',
          odpType: String(device.odp_type || ''),
          installationType: String(device.installation_type || ''),
          splitterRatio: String(device.splitter_ratio || ''),
          totalPortsActual: String(device.total_ports || total || 8),
          deviceStatus: String(device.status || 'installed'),
          longitude: coordinateDraft(device.longitude),
          latitude: coordinateDraft(device.latitude),
        };
        const stored = await Preferences.get({ key: draftKey(device.id) });
        const persisted = stored.value ? (JSON.parse(stored.value) as PersistedValidationDraft) : null;
        if (cancelled) return;
        if (persisted) {
          setIdentity({
            ...defaultIdentity,
            ...persisted.identity,
            deviceNameNew: normalizeNewDeviceNameDraft(persisted.identity?.deviceNameNew, oldDeviceName),
          });
          setConditions(mergePersistedConditions(emptyConditions(), persisted.conditions));
          setFindings(persisted.findings || '');
          setActiveStep(persisted.activeStep || 'identity');
          const normalizedPorts = Object.fromEntries(
            Object.entries(persisted.portDrafts || {}).map(([key, draft]) => [key, { ...draft, status: normalizePortStatus(draft.status) }])
          ) as Record<string, PortDraft>;
          setPortDrafts(Object.keys(normalizedPorts).length ? normalizedPorts : defaultPorts);
          setDraftRestored(true);
        } else {
          setIdentity(defaultIdentity);
          setPortDrafts(defaultPorts);
          setDraftRestored(false);
        }
        setDraftHydrated(true);
      } catch (err) {
        if (!cancelled) setError((err as Error).message || t('validation.loading'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadFormData();
    return () => {
      cancelled = true;
    };
  }, [accessToken, device]);

  useEffect(() => {
    if (!device?.id || !draftHydrated) return;
    const timeout = window.setTimeout(() => {
      const payload: PersistedValidationDraft = {
        activeStep,
        findings,
        identity,
        conditions: serializeConditions(conditions),
        portDrafts,
        savedAt: new Date().toISOString(),
      };
      Preferences.set({ key: draftKey(device.id), value: JSON.stringify(payload) }).catch((err) => console.warn('Failed to save validation draft:', err));
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [activeStep, conditions, device?.id, draftHydrated, findings, identity, portDrafts]);

  useEffect(() => {
    scrollToScreenTop();
  }, [activeStep]);

  useEffect(() => {
    setPortDrafts((prev) => {
      const next = { ...prev };
      for (const index of portIndexes) {
        if (!next[String(index)]) {
          next[String(index)] = { status: 'idle', attenuation: '', customer_id: '', ont_device_id: '', notes: '' };
        }
      }
      Object.keys(next).forEach((key) => {
        if (!portIndexes.includes(Number(key))) delete next[key];
      });
      return next;
    });
  }, [portIndexes]);

  const issues = useMemo(() => {
    const result: Array<{ step: StepKey; message: string }> = [];
    if (!device) result.push({ step: 'identity', message: t('validation.idRequired') });
    if (!identity.odpType.trim()) result.push({ step: 'identity', message: t('validation.odpTypeRequired') });
    if (!identity.installationType.trim()) result.push({ step: 'identity', message: t('validation.installationRequired') });
    if (!identity.totalPortsActual.trim()) result.push({ step: 'identity', message: t('validation.totalPortRequired') });
    if (!identity.splitterRatio.trim()) result.push({ step: 'identity', message: t('validation.splitterRequired') });
    if (!isValidLongitude(identity.longitude || '')) result.push({ step: 'identity', message: t('validation.longitudeInvalid') });
    if (!isValidLatitude(identity.latitude || '')) result.push({ step: 'identity', message: t('validation.latitudeInvalid') });

    PHOTO_ITEMS.forEach((item) => {
    if (!photos[item.key].file) result.push({ step: 'initial_photos', message: t('validation.photoRequired', { label: t(item.labelKey) }) });
    });

    CONDITION_ITEMS.forEach((item) => {
      const check = conditions[item.key];
      if (!check.condition) result.push({ step: 'condition', message: t('validation.photoRequired', { label: `${t('validation.condition')} ${t(item.labelKey)}` }) });
      if (!check.photo) result.push({ step: 'condition', message: t('validation.photoRequired', { label: `Evidence ${t(item.labelKey)}` }) });
      if (check.condition && !isGoodCondition(check.condition) && !check.note.trim()) {
        result.push({ step: 'condition', message: t('validation.technicalNoteRequired', { label: t(item.labelKey) }) });
      }
    });

    portIndexes.forEach((portIndex) => {
      const draft = portDrafts[String(portIndex)];
      if (draft?.attenuation.trim() && !Number.isFinite(Number(draft.attenuation))) {
        result.push({ step: 'ports', message: t('validation.valueNumeric', { port: portIndex }) });
      }
      if (draft?.status === 'used' && !draft.customer_id && !draft.ont_device_id) {
        result.push({ step: 'ports', message: t('validation.portUsedRequired', { port: portIndex }) });
      }
    });

    return result;
  }, [conditions, device, identity, photos, portDrafts, portIndexes, t]);

  const completedByStep = useMemo<Record<StepKey, boolean>>(
    () => ({
      identity: !issues.some((item) => item.step === 'identity'),
      initial_photos: !issues.some((item) => item.step === 'initial_photos'),
      condition: !issues.some((item) => item.step === 'condition'),
      ports: !issues.some((item) => item.step === 'ports'),
      review: issues.length === 0,
    }),
    [issues],
  );

  const activeIndex = STEPS.findIndex((step) => step.key === activeStep);
  const currentStep = STEPS[activeIndex] || STEPS[0];
  const stepLabels: Record<StepKey, string> = {
    identity: t('validation.identity'),
    initial_photos: t('validation.initialPhotos'),
    condition: t('validation.condition'),
    ports: t('validation.ports'),
    review: t('validation.review'),
  };
  const stepTitles: Record<StepKey, string> = {
    identity: t('validation.identityTitle'),
    initial_photos: t('validation.initialInspection'),
    condition: t('validation.conditionChecklist'),
    ports: t('validation.portReview'),
    review: t('validation.reviewSubmit'),
  };

  const showDialog = (tone: ActivityDialogTone, title: string, description?: string) => {
    setDialog({ open: true, tone, title, description });
  };

  const showPhotoError = (message: string) => {
    setError(message);
    showDialog('error', t('validation.evidenceFailed'), message);
  };

  const closeDialog = () => {
    const nextSubmittedDevice = submittedDevice;
    setDialog((prev) => ({ ...prev, open: false }));
    setSubmittedDevice(null);
    if (dialog.tone === 'success' && nextSubmittedDevice) {
      onSubmitted?.(nextSubmittedDevice);
    }
  };

  const requestClose = () => {
    if (submitting) return;
    setCloseConfirmOpen(true);
  };

  const confirmClose = () => {
    setCloseConfirmOpen(false);
    onClose();
  };

  function updateCondition(key: ConditionKey, changes: Partial<ConditionDraft>) {
    setConditions((prev) => ({ ...prev, [key]: { ...prev[key], ...changes } }));
  }

  function updatePort(portIndex: number, changes: Partial<PortDraft>) {
    setPortDrafts((prev) => {
      const current = prev[String(portIndex)] || { status: 'idle', attenuation: '', customer_id: '', ont_device_id: '', notes: '' };
      const next = { ...current, ...changes };
      if (changes.status === 'idle' || changes.status === 'rusak') {
        next.customer_id = '';
        next.ont_device_id = '';
      }
      return { ...prev, [String(portIndex)]: next };
    });
  }

  function selectPortCustomer(portIndex: number, customerId: string) {
    if (customerId) {
      const usedElsewhere = (Object.entries(portDrafts) as Array<[string, PortDraft]>).some(([index, draft]) => Number(index) !== portIndex && draft.customer_id === customerId);
      if (usedElsewhere) {
        setDialog({ open: true, tone: 'warning', title: t('validation.customerAlreadyUsed'), description: t('validation.customerAlreadyUsedDescription') });
        return;
      }
    }
    const pairedOnt = customerId ? ontDevices.find((item) => item.customer_id === customerId && (!device?.pop_id || item.pop_id === device.pop_id)) : null;
    updatePort(portIndex, {
      status: customerId ? 'used' : portDrafts[String(portIndex)]?.status || 'idle',
      customer_id: customerId,
      ont_device_id: pairedOnt?.id || '',
    });
  }

  function selectPortOnt(portIndex: number, ontId: string) {
    const ont = ontDevices.find((item) => item.id === ontId) || null;
    updatePort(portIndex, {
      status: ontId ? 'used' : portDrafts[String(portIndex)]?.status || 'idle',
      ont_device_id: ontId,
      customer_id: ont?.customer_id || '',
    });
  }

  async function useCurrentLocation() {
    setLocating(true);
    setError('');
    try {
      const location = await readCurrentLocation();
      if (location.latitude === null || location.longitude === null) {
        const message = t('validation.locationUnavailable');
        setError(message);
        showDialog('warning', t('validation.locationUnavailableTitle'), message);
        return;
      }
      setIdentity((prev) => ({
        ...prev,
        latitude: location.latitude?.toFixed(6) || '',
        longitude: location.longitude?.toFixed(6) || '',
      }));
    } finally {
      setLocating(false);
    }
  }

  async function uploadEvidence() {
    if (!device) return { fieldInspection: {}, evidenceAttachments: [] as AttachmentRef[] };
    const evidenceAttachments: AttachmentRef[] = [];
    const initial_photos: Record<string, { label: string; captured_at: string | null; location: ReturnType<typeof locationSnapshot>; attachment?: AttachmentRef }> = {};
    const condition_checks: Record<string, { label: string; condition: string | null; note: string | null; captured_at: string | null; location: ReturnType<typeof locationSnapshot>; attachment?: AttachmentRef }> = {};

    setSubmitStatus(t('validation.uploadInitial'));
    await Promise.all(PHOTO_ITEMS.map(async (item) => {
      const photo = photos[item.key];
      const file = photo.file;
      if (!file) {
        initial_photos[item.key] = { label: t(item.labelKey), captured_at: null, location: null };
        return;
      }
      const uploaded = await api.uploadAttachment(accessToken, file, { entity_id: device.id });
      const attachment = { id: uploaded.data.id, attachment_id: uploaded.data.attachment_id, name: uploaded.data.original_name };
      evidenceAttachments.push(attachment);
      initial_photos[item.key] = { label: t(item.labelKey), captured_at: photo.capturedAt, location: locationSnapshot(photo.location), attachment };
    }));

    setSubmitStatus(t('validation.uploadCondition'));
    await Promise.all(CONDITION_ITEMS.map(async (item) => {
      const check = conditions[item.key];
      let attachment: AttachmentRef | undefined;
      if (check.photo) {
        const uploaded = await api.uploadAttachment(accessToken, check.photo, { entity_id: device.id });
        attachment = { id: uploaded.data.id, attachment_id: uploaded.data.attachment_id, name: uploaded.data.original_name };
        evidenceAttachments.push(attachment);
      }
      condition_checks[item.key] = {
        label: t(item.labelKey),
        condition: nullIfEmpty(check.condition),
        note: nullIfEmpty(check.note),
        captured_at: check.photoCapturedAt,
        location: locationSnapshot(check.photoLocation),
        ...(attachment ? { attachment } : {}),
      };
    }));

    return { fieldInspection: { initial_photos, condition_checks }, evidenceAttachments };
  }

  async function handleSubmit() {
    if (!device) {
      const message = 'ODP belum dipilih. Mulai validasi hanya dari scan QR device di bottom navigation.';
      setError(message);
      showDialog('warning', 'ODP belum dipilih', message);
      setActiveStep('identity');
      return;
    }
    const firstIssue = issues[0];
    if (firstIssue) {
      setError(firstIssue.message);
      showDialog('warning', t('validation.validationIncomplete'), firstIssue.message);
      setActiveStep(firstIssue.step);
      return;
    }

    setSubmitting(true);
    setError('');
    setSubmitStatus(t('validation.preparingPayload'));

    try {
      const connected = await isNetworkConnected();
      if (!connected) {
        setSubmitStatus('Menyimpan draft offline...');
        const offlinePhotos: OfflinePhotoEntry[] = [];
        for (const item of PHOTO_ITEMS) {
          const photo = photos[item.key];
          if (photo.file) {
            const b64 = await fileToBase64(photo.file);
            offlinePhotos.push({
              key: item.key,
              label: t(item.labelKey),
              base64: b64,
              fileName: photo.file.name,
              capturedAt: photo.capturedAt,
              location: photo.location ? { latitude: photo.location.latitude, longitude: photo.location.longitude } : null,
            });
          }
        }
        for (const item of CONDITION_ITEMS) {
          const check = conditions[item.key];
          if (check.photo) {
            const b64 = await fileToBase64(check.photo);
            offlinePhotos.push({
              key: item.key,
              label: t(item.labelKey),
              base64: b64,
              fileName: check.photo.name,
              capturedAt: check.photoCapturedAt,
              location: check.photoLocation ? { latitude: check.photoLocation.latitude, longitude: check.photoLocation.longitude } : null,
            });
          }
        }

        const summary = summaryPorts(portDrafts);
        const oldDeviceName = getOldDeviceName(device);
        const newDeviceName = normalizeNewDeviceNameDraft(identity.deviceNameNew, oldDeviceName);
        const fieldLongitude = toNumberOrNull(identity.longitude || '');
        const fieldLatitude = toNumberOrNull(identity.latitude || '');
        const fieldStatus = nullIfEmpty(identity.deviceStatus) || device.status || null;

        const offlinePayload = {
          entity_id: device.id,
          checklist: buildLegacyChecklist(conditions, portDrafts),
          finding_note: nullIfEmpty(findings),
          evidence_attachments: [],
          payload_snapshot: {
            source: 'mobile-validator',
            device: {
              id: device.id,
              ...(newDeviceName ? { device_name: newDeviceName } : {}),
              status: fieldStatus,
              splitter_ratio: nullIfEmpty(identity.splitterRatio),
              odp_type: nullIfEmpty(identity.odpType),
              installation_type: nullIfEmpty(identity.installationType),
              total_ports: totalPortsActual,
              used_ports: summary.used,
              address: device.address || null,
              longitude: fieldLongitude,
              latitude: fieldLatitude,
            },
            field_validation: {
              validation_date: new Date().toISOString().slice(0, 10),
              validation_status: (Object.values(conditions) as ConditionDraft[]).some((item) => item.condition && !isGoodCondition(item.condition)) ? 'warning' : 'valid',
              inventory_id: device.device_id || null,
              old_device_name: oldDeviceName,
              new_device_name: newDeviceName || null,
              device_status: fieldStatus,
              pop_id: device.pop_id || null,
              pop_name: pop ? getPopName(pop) : null,
              address: device.address || null,
              longitude: fieldLongitude,
              latitude: fieldLatitude,
              odp_type: nullIfEmpty(identity.odpType),
              installation_type: nullIfEmpty(identity.installationType),
              splitter_ratio: nullIfEmpty(identity.splitterRatio),
              total_ports: totalPortsActual,
              port_summary: summary,
            },
            field_inspection: { initial_photos: {}, condition_checks: {} },
            port_summary: summary,
            device_ports: portIndexes.map((portIndex) => {
              const existing = devicePorts.find((port) => Number(port.port_index) === portIndex);
              const draft = portDrafts[String(portIndex)];
              return {
                id: existing?.id || null,
                port_index: portIndex,
                port_label: existing?.port_label || `#${portIndex}`,
                status: draft.status,
                customer_id: draft.customer_id || null,
                ont_device_id: draft.ont_device_id || null,
                notes: nullIfEmpty(draft.notes),
                attenuation_db: toNumberOrNull(draft.attenuation),
              };
            }),
          },
        };

        await saveOfflineValidationItem({
          id: `offline-${Date.now()}-${device.id}`,
          deviceId: device.id,
          deviceName: getDeviceName(device),
          queuedAt: new Date().toISOString(),
          payload: offlinePayload,
          photos: offlinePhotos,
        });

        await Preferences.remove({ key: draftKey(device.id) });
        setSubmittedDevice(device);
        showDialog('info', 'Validasi Disimpan Offline', 'Koneksi internet tidak tersedia. Data disimpan di memori HP dan akan otomatis terkirim saat sinyal pulih.');
        return;
      }

      const { fieldInspection, evidenceAttachments } = await uploadEvidence();
      setSubmitStatus(t('validation.requestSending'));
      const validationPorts = portIndexes.map((portIndex) => {
        const existing = devicePorts.find((port) => Number(port.port_index) === portIndex);
        const draft = portDrafts[String(portIndex)];
        return {
          id: existing?.id || null,
          port_index: portIndex,
          port_label: existing?.port_label || `#${portIndex}`,
          status: draft.status,
          customer_id: draft.customer_id || null,
          ont_device_id: draft.ont_device_id || null,
          notes: nullIfEmpty(draft.notes),
          attenuation_db: toNumberOrNull(draft.attenuation),
        };
      });
      const summary = summaryPorts(portDrafts);
      const oldDeviceName = getOldDeviceName(device);
      const newDeviceName = normalizeNewDeviceNameDraft(identity.deviceNameNew, oldDeviceName);
      const fieldLongitude = toNumberOrNull(identity.longitude || '');
      const fieldLatitude = toNumberOrNull(identity.latitude || '');
      const fieldStatus = nullIfEmpty(identity.deviceStatus) || device.status || null;
      const payload = {
        entity_id: device.id,
        checklist: buildLegacyChecklist(conditions, portDrafts),
        finding_note: nullIfEmpty(findings),
        evidence_attachments: evidenceAttachments,
        payload_snapshot: {
          source: 'mobile-validator',
          device: {
            id: device.id,
            ...(newDeviceName
              ? { device_name: newDeviceName }
              : {}),
            status: fieldStatus,
            splitter_ratio: nullIfEmpty(identity.splitterRatio),
            odp_type: nullIfEmpty(identity.odpType),
            installation_type: nullIfEmpty(identity.installationType),
            total_ports: totalPortsActual,
            used_ports: summary.used,
            address: device.address || null,
            longitude: fieldLongitude,
            latitude: fieldLatitude,
          },
          field_validation: {
            validation_date: new Date().toISOString().slice(0, 10),
            validation_status: (Object.values(conditions) as ConditionDraft[]).some((item) => item.condition && !isGoodCondition(item.condition)) ? 'warning' : 'valid',
            inventory_id: device.device_id || null,
            old_device_name: oldDeviceName,
            new_device_name: newDeviceName || null,
            device_status: fieldStatus,
            pop_id: device.pop_id || null,
            pop_name: pop ? getPopName(pop) : null,
            address: device.address || null,
            longitude: fieldLongitude,
            latitude: fieldLatitude,
            odp_type: nullIfEmpty(identity.odpType),
            installation_type: nullIfEmpty(identity.installationType),
            splitter_ratio: nullIfEmpty(identity.splitterRatio),
            total_ports: totalPortsActual,
            port_summary: summary,
          },
          field_inspection: fieldInspection,
          port_summary: summary,
          device_ports: validationPorts,
        },
      };
      await api.submitValidation(accessToken, payload);
      setSubmitStatus(t('validation.clearDraft'));
      await Preferences.remove({ key: draftKey(device.id) });
      setSubmittedDevice(device);
      showDialog('success', t('validation.submitSuccess'), t('validation.submitDescription'));
    } catch (err) {
      const message = (err as Error).message || t('validation.submitFailed');
      setError(message);
      showDialog('error', t('validation.submitFailedTitle'), message);
    } finally {
      setSubmitting(false);
      setSubmitStatus('');
    }
  }

  function goNext() {
    const next = STEPS[Math.min(activeIndex + 1, STEPS.length - 1)];
    setActiveStep(next.key);
  }

  function goBack() {
    const prev = STEPS[Math.max(activeIndex - 1, 0)];
    setActiveStep(prev.key);
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-page-x app-page-bottom flex-1 pt-[calc(var(--safe-area-top)+0.85rem)]"
    >
      <div className="mb-5 flex items-center justify-between">
        <button onClick={requestClose} className="flex h-11 w-11 items-center justify-center rounded-[var(--app-radius-control)] border border-border/60 bg-card shadow-neumorphic-light">
          <X className="h-5 w-5 text-foreground" />
        </button>
        <div className="text-center">
          <p className="text-xs font-semibold text-muted-foreground">{t('validation.formTitle')}</p>
          <h2 className="text-base font-semibold text-foreground">{stepTitles[currentStep.key]}</h2>
        </div>
        <div className="w-11" />
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1 [mask-image:linear-gradient(to right,#000 calc(100%-20px),transparent)]">
        {STEPS.map((step) => (
          <React.Fragment key={step.key}>
            <StepPill
              label={stepLabels[step.key]}
              active={activeStep === step.key}
              done={completedByStep[step.key]}
              onClick={() => setActiveStep(step.key)}
            />
          </React.Fragment>
        ))}
      </div>

      <div className="mb-4 rounded-[var(--app-radius-card)] border border-primary/30 bg-primary p-4 text-primary-foreground shadow-liquid">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-[var(--app-radius-control)] bg-white/15 shrink-0">
              <Cpu className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-primary-foreground">{t('validation.targetOdp')}</p>
              <h3 className="truncate text-base font-bold">{device ? getDeviceName(device) : deviceName}</h3>
              <p className="truncate font-mono text-xs text-primary-foreground">{device ? getDeviceSerial(device) : t('validation.noDevice')}</p>
              <p className="truncate font-mono text-xs text-primary-foreground">{t('validation.popContext')}: {getValidationPopName(pop)}</p>
            </div>
          </div>
        </div>
      </div>

      {!device ? (
        <div className="rounded-[var(--app-radius-card)] border border-amber-500/30 bg-amber-500/10 p-5 shadow-liquid">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">{t('validation.notFound')}</p>
              <p className="mt-2 text-xs font-medium leading-relaxed text-amber-700/80 dark:text-amber-300/80">
                {t('validation.notFoundDescription')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-[var(--app-radius-control)] bg-amber-600 py-4 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('regionMismatch.back')}
          </button>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="mb-4 rounded-[var(--app-radius-control)] border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700">
          <div className="flex gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        </div>
      ) : null}

      {draftRestored ? (
        <div className="mb-4 rounded-[var(--app-radius-control)] border border-primary/20 bg-primary/10 p-4 text-xs font-bold leading-relaxed text-primary">
          {t('validation.draftRestored')}
        </div>
      ) : null}

      {device && loading ? (
        <AppLoader variant="card" label={t('validation.loading')} description={t('validation.loadingDescription')} className="min-h-[280px]" />
      ) : device ? (
        <div className="app-surface rounded-[var(--app-radius-card)] p-5">
          {activeStep === 'identity' ? (
            <div className="space-y-4">
              <InputGroup label={t('validation.oldOdpName')}>
                <input value={getOldDeviceName(device)} readOnly className="field-input opacity-70" />
              </InputGroup>
              <InputGroup label={t('validation.newOdpName')}>
                <input value={identity.deviceNameNew} onChange={(event) => setIdentity((prev) => ({ ...prev, deviceNameNew: event.target.value }))} placeholder={t('validation.newOdpPlaceholder')} className="field-input" />
              </InputGroup>
              <InputGroup label="Tipe ODP">
                <MiniSelect value={identity.odpType} onChange={(value) => setIdentity((prev) => ({ ...prev, odpType: value }))} placeholder={t('validation.selectOdpType')} options={odpTypes.map((item) => ({ value: item.odp_type_name, label: item.odp_type_code ? `${item.odp_type_name} (${item.odp_type_code})` : item.odp_type_name }))} />
              </InputGroup>
              <InputGroup label={t('validation.installationType')}>
                <MiniSelect value={identity.installationType} onChange={(value) => setIdentity((prev) => ({ ...prev, installationType: value }))} placeholder={t('validation.selectInstallation')} options={installationTypes.map((item) => ({ value: item.installation_type_name, label: item.installation_type_code ? `${item.installation_type_name} (${item.installation_type_code})` : item.installation_type_name }))} />
              </InputGroup>
              <InputGroup label={t('validation.deviceStatus')}>
                <MiniSelect value={identity.deviceStatus} onChange={(value) => setIdentity((prev) => ({ ...prev, deviceStatus: value }))} placeholder={t('validation.selectStatus')} options={DEVICE_STATUSES.map((status) => ({ value: status, label: status }))} />
              </InputGroup>
              <div className="grid grid-cols-2 gap-3">
                <InputGroup label={t('validation.totalPortActual')}>
                  <MiniSelect
                    value={identity.totalPortsActual}
                    onChange={(value) => setIdentity((prev) => ({ ...prev, totalPortsActual: value }))}
                    placeholder="Port"
                    options={[...new Set([8, 16, 24, 32, ...splitterProfiles.map((item) => item.output_port_count || 0).filter(Boolean)])].map((value) => ({ value: String(value), label: `${value} Port` }))}
                  />
                </InputGroup>
                <InputGroup label={t('validation.splitterRatio')}>
                  <MiniSelect
                    value={identity.splitterRatio}
                    onChange={(value) => {
                      const profile = splitterProfiles.find((item) => item.ratio_label === value);
                      setIdentity((prev) => ({
                        ...prev,
                        splitterRatio: value,
                        totalPortsActual: profile?.output_port_count ? String(profile.output_port_count) : prev.totalPortsActual,
                      }));
                    }}
                    placeholder={t('validation.splitterRatio')}
                    options={splitterProfiles.map((item) => ({ value: item.ratio_label, label: item.ratio_label }))}
                  />
                </InputGroup>
              </div>
              <div className="rounded-[var(--app-radius-control)] border border-border/60 bg-card p-3 shadow-neumorphic-light">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="app-label">{t('validation.coordinates')}</p>
                    <p className="mt-1 text-xs font-bold text-muted-foreground">{t('validation.coordinatesDescription')}</p>
                  </div>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={() => void useCurrentLocation()}
                    className="flex shrink-0 items-center gap-2 rounded-[var(--app-radius-control)] bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-70"
                  >
                    {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
                    {t('validation.currentLocation')}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <InputGroup label="Longitude">
                    <input
                      inputMode="decimal"
                      value={identity.longitude}
                      onChange={(event) => setIdentity((prev) => ({ ...prev, longitude: event.target.value }))}
                      placeholder="107.818181"
                      className="field-input"
                    />
                  </InputGroup>
                  <InputGroup label="Latitude">
                    <input
                      inputMode="decimal"
                      value={identity.latitude}
                      onChange={(event) => setIdentity((prev) => ({ ...prev, latitude: event.target.value }))}
                      placeholder="-6.482323"
                      className="field-input"
                    />
                  </InputGroup>
                </div>
              </div>
              <div className="rounded-[var(--app-radius-control)] bg-primary/10 p-4 text-xs font-bold leading-relaxed text-primary">
                POP: {getValidationPopName(pop)} - {t('validation.loadingDescription')}
              </div>
            </div>
          ) : null}

          {activeStep === 'initial_photos' ? (
            <div className="space-y-3">
              {PHOTO_ITEMS.map((item) => (
                <React.Fragment key={item.key}>
                  <FilePicker
                    label={t(item.labelKey)}
                    file={photos[item.key].file}
                    capturedAt={photos[item.key].capturedAt}
                    location={photos[item.key].location}
                    deviceName={device ? getDeviceName(device) : deviceName}
                    popName={getValidationPopName(pop)}
                    onError={showPhotoError}
                    onChange={(result) => setPhotos((prev) => ({
                      ...prev,
                      [item.key]: {
                        file: result.file,
                        capturedAt: result.capturedAt,
                        location: result.location,
                      },
                    }))}
                  />
                </React.Fragment>
              ))}
            </div>
          ) : null}

          {activeStep === 'condition' ? (
            <div className="space-y-4">
              {CONDITION_ITEMS.map((item) => {
                const draft = conditions[item.key];
                return (
                  <div key={item.key} className="rounded-[var(--app-radius-control)] border border-border/60 bg-card p-4 shadow-neumorphic-light">
                    <p className="mb-3 text-xs font-semibold text-foreground">{t(item.labelKey)}</p>
                    <div className="mb-3 grid grid-cols-2 gap-2">
                      {item.options.map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={draft.condition === option}
                          onClick={() => updateCondition(item.key, { condition: option })}
                          className={`rounded-[var(--app-radius-control)] border px-3 py-3 text-xs font-semibold ${draft.condition === option ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground'}`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      aria-label={t('validation.conditionNotePlaceholder')}
                      value={draft.note}
                      onChange={(event) => updateCondition(item.key, { note: event.target.value })}
                      placeholder={t('validation.conditionNotePlaceholder')}
                      className="mb-3 w-full resize-none rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-bold outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring"
                    />
                    <FilePicker
                      label={`Evidence ${t(item.labelKey)}`}
                      file={draft.photo}
                      capturedAt={draft.photoCapturedAt}
                      location={draft.photoLocation}
                      deviceName={device ? getDeviceName(device) : deviceName}
                      popName={getValidationPopName(pop)}
                      onError={showPhotoError}
                      onChange={(result) => updateCondition(item.key, {
                        photo: result.file,
                        photoCapturedAt: result.capturedAt,
                        photoLocation: result.location,
                      })}
                    />
                  </div>
                );
              })}
            </div>
          ) : null}

          {activeStep === 'ports' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-2 max-[359px]:grid-cols-2">
                <PortMetric label={t('detail.portTotal')} value={portSummary.total} />
                <PortMetric label={t('detail.portUsed')} value={portSummary.used} />
                <PortMetric label={t('detail.portIdle')} value={portSummary.idle} />
                <PortMetric label={t('detail.portBroken')} value={portSummary.broken} />
              </div>
              {portIndexes.map((portIndex) => {
                const draft = portDrafts[String(portIndex)] || { status: 'idle', attenuation: '', customer_id: '', ont_device_id: '', notes: '' };
                return (
                  <div key={portIndex} className="rounded-[var(--app-radius-control)] border border-border/60 bg-card p-4 shadow-neumorphic-light">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-semibold text-foreground">Port #{portIndex}</p>
                      <span className="rounded-full bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">{draft.status}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <MiniSelect value={draft.status} onChange={(value) => updatePort(portIndex, { status: value })} placeholder="Status" options={PORT_STATUSES.map((status) => ({ value: status, label: status }))} />
                      <input
                        inputMode="decimal"
                        value={draft.attenuation}
                        onChange={(event) => updatePort(portIndex, { attenuation: event.target.value })}
                        placeholder={t('validation.attenuationOptional')}
                        className="field-input"
                      />
                    </div>
                    <div className="mt-3 space-y-3">
                      {draft.status === 'idle' || draft.status === 'used' ? (
                        <>
                          <MiniSelect value={draft.customer_id} onChange={(value) => selectPortCustomer(portIndex, value)} placeholder={t('validation.customerRelated')} options={customers.map((item) => ({ value: item.id, label: customerLabel(item) }))} />
                          <MiniSelect value={draft.ont_device_id} onChange={(value) => selectPortOnt(portIndex, value)} placeholder={t('validation.ontRelated')} options={ontDevices.map((item) => ({ value: item.id, label: ontLabel(item) }))} />
                        </>
                      ) : (
                        <p className="rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 px-4 py-3 text-xs font-medium text-muted-foreground">{t('validation.portBrokenNoCustomer')}</p>
                      )}
                      <textarea
                        rows={2}
                        value={draft.notes}
                        onChange={(event) => updatePort(portIndex, { notes: event.target.value })}
                        placeholder={t('validation.portNotesPlaceholder')}
                        className="w-full resize-none rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-bold outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {activeStep === 'review' ? (
            <div className="space-y-4">
              <div className="rounded-[var(--app-radius-control)] border border-border/60 bg-card p-4 shadow-neumorphic-light">
                <div className="flex items-center gap-3">
                  <FileCheck2 className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{t('validation.reviewSubmit')}</p>
                    <p className="text-xs font-bold text-muted-foreground">{issues.length ? t('validation.issueRemaining', { count: issues.length }) : t('validation.readyApproval')}</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <ReviewMetric label={t('validation.initialPhotos')} value={`${PHOTO_ITEMS.filter((item) => photos[item.key].file).length}/${PHOTO_ITEMS.length}`} />
                  <ReviewMetric label={t('validation.condition')} value={`${CONDITION_ITEMS.filter((item) => conditions[item.key].condition).length}/${CONDITION_ITEMS.length}`} />
                  <ReviewMetric label={t('validation.ports')} value={`${portIndexes.length}/${portIndexes.length}`} />
                  <ReviewMetric label={t('validation.issue')} value={issues.length} />
                </div>
              </div>
              <InputGroup label={t('validation.findings')}>
                <textarea value={findings} onChange={(event) => setFindings(event.target.value)} rows={4} className="w-full resize-none rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-base font-bold outline-none sm:text-sm focus:ring-2 focus:ring-ring focus:border-ring" placeholder={t('validation.findingsPlaceholder')} />
              </InputGroup>
              {issues.length ? (
                <div className="space-y-2">
                  {issues.slice(0, 6).map((issue, index) => (
                    <button key={`${issue.step}-${index}`} type="button" onClick={() => setActiveStep(issue.step)} className="w-full rounded-[var(--app-radius-control)] border border-amber-100 bg-amber-50 px-4 py-3 text-start text-xs font-bold text-amber-800">
                      {issue.message}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {device ? <div className="app-fixed-bottom fixed left-1/2 z-40 grid w-[min(calc(100%-1.5rem),28rem)] -translate-x-1/2 grid-cols-2 gap-3">
        <button
          type="button"
          onClick={activeIndex === 0 ? requestClose : goBack}
          className="flex items-center justify-center gap-2 rounded-[var(--app-radius-control)] border border-border/60 bg-card py-4 text-xs font-semibold text-muted-foreground shadow-liquid"
        >
          {activeIndex === 0 ? <ArrowLeft className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {activeIndex === 0 ? t('validation.back') : t('validation.previous')}
        </button>
        {activeStep === 'review' ? (
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="flex items-center justify-center gap-2 rounded-[var(--app-radius-control)] bg-primary py-4 text-xs font-semibold text-primary-foreground shadow-liquid disabled:opacity-70"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {t('validation.submit')}
          </button>
        ) : (
          <button type="button" onClick={goNext} className="flex items-center justify-center gap-2 rounded-[var(--app-radius-control)] bg-primary py-4 text-xs font-semibold text-primary-foreground shadow-liquid">
            {t('validation.next')}
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div> : null}

      {closeConfirmOpen ? (
        <div className="fixed inset-0 z-[190] flex items-center justify-center bg-slate-950/40 px-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="validation-close-confirm-title">
          <div ref={closeConfirmRef} className="w-full max-w-sm rounded-[var(--app-radius-sheet)] border border-border/60 bg-card p-5 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[var(--app-radius-card)] border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 id="validation-close-confirm-title" className="text-lg font-semibold tracking-tight text-foreground">Keluar dari form validasi?</h3>
            <p className="mt-2 text-sm font-bold leading-relaxed text-muted-foreground">
              Progress form tersimpan sebagai draft lokal di perangkat ini, tetapi validasi belum dikirim sebelum kamu menekan Submit.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setCloseConfirmOpen(false)}
                className="rounded-[var(--app-radius-control)] bg-primary px-4 py-4 text-xs font-semibold text-primary-foreground shadow-liquid"
              >
                Lanjutkan Validasi
              </button>
              <button
                type="button"
                onClick={confirmClose}
                className="rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-4 text-xs font-semibold text-muted-foreground shadow-neumorphic-light"
              >
                Keluar Form
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ActivityDialog
        open={submitting || dialog.open}
        tone={submitting ? 'loading' : dialog.tone}
        title={submitting ? t('validation.submit') : dialog.title}
        description={submitting ? submitStatus || t('validation.processing') : dialog.description}
        onClose={submitting ? undefined : closeDialog}
        confirmLabel={dialog.tone === 'success' ? t('validation.detailOpen') : t('validation.understand')}
      />
    </motion.div>
  );
}

