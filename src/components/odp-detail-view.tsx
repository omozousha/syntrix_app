import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Cpu, Download, History, Image as ImageIcon, MapPin, Network, X } from 'lucide-react';
import { motion } from 'motion/react';
import { api, type CustomerItem, type DeviceItem, type DevicePortItem, type DeviceTopologySummary, type PopItem, type TenantItem, type ValidationRecordItem, type ValidationRequestItem } from '../services/api';
import { formatRelativeDate, getDeviceName, getDeviceSerial, getPopLocation, getPopName, toBadgeStatus } from '../lib/validator-app';
import { saveImageToDevice } from '../lib/native-image-saver';
import { useLocale } from '../lib/locale';
import { AppLoader } from './app-loader';
import { StatusBadge } from './status-badge';
import { AppAlert, AppCard, cx } from './ui/app-ui';
import { AppToast, type AppToastTone } from './ui/app-toast';
import { DetailSection, InfoTile, valueOf } from './odp-detail-parts';

const GALLERY_COLUMNS = 3;
const GALLERY_ROW_HEIGHT = 136;
const GALLERY_VIEWPORT_HEIGHT = 288;
const GALLERY_OVERSCAN_ROWS = 1;
const THUMBNAIL_MAX_WIDTH = 360;
const THUMBNAIL_QUALITY = 0.52;
const thumbnailUrlCache = new Map<string, string>();
const fullImageUrlCache = new Map<string, string>();

type OdpDetailViewProps = {
  accessToken?: string | null;
  device: DeviceItem;
  pop?: PopItem | null;
  regionName?: string | null;
  onBack: () => void;
};

function getDeviceTypeKey(device: DeviceItem) {
  return String(device.device_type_key || device.device_type?.device_type_key || device.device_type?.device_type_code || device.asset_group || 'DEVICE').toUpperCase();
}

function getPortStatusClass(status?: string | null) {
  const value = String(status || 'idle').toLowerCase();
  if (value === 'used') return 'bg-emerald-500';
  if (value === 'reserved') return 'bg-amber-400';
  if (value === 'down' || value === 'maintenance') return 'bg-rose-500';
  return 'bg-slate-300';
}

function getPortStatusTone(status?: string | null) {
  const value = String(status || 'idle').toLowerCase();
  if (value === 'used') return 'border-emerald-200 bg-emerald-50/80';
  if (value === 'reserved') return 'border-amber-200 bg-amber-50/80';
  if (value === 'down' || value === 'maintenance') return 'border-rose-200 bg-rose-50/80';
  return 'border-slate-200 bg-white';
}

function getCustomerCid(customer?: CustomerItem | null) {
  return valueOf(customer?.customer_number || customer?.customer_code);
}

function getValidatorLabel(record: ValidationRecordItem) {
  return valueOf(record.validator_name || record.validator_email || record.validator_user_code);
}

function getActorLabel(...values: Array<string | null | undefined>) {
  const value = values.find((item) => item && !/^[0-9a-f-]{32,36}$/i.test(String(item)));
  return value || '-';
}

function getEffectiveValidationStatus(device: DeviceItem, latestRequest?: ValidationRequestItem | null) {
  const requestStatus = String(latestRequest?.current_status || '').trim().toLowerCase();
  if (requestStatus && requestStatus !== 'validated') return requestStatus;
  return device.validation_status || 'unvalidated';
}

function formatValidationStatus(value?: string | null) {
  const status = String(value || 'unvalidated').toLowerCase();
  if (status === 'ongoing_validated') return 'Ongoing';
  if (status === 'pending_async') return 'Pending Superadmin';
  if (status === 'rejected_by_adminregion') return 'Rejected Admin Region';
  if (status === 'rejected_by_superadmin') return 'Rejected Superadmin';
  if (status === 'validated' || status === 'valid') return 'Validated';
  return status.replaceAll('_', ' ');
}

type GalleryAttachment = {
  id: string;
  name?: string;
};

function pushGalleryRef(refs: GalleryAttachment[], seen: Set<string>, id: unknown, name?: unknown) {
  const cleanId = String(id || '').trim();
  if (!cleanId || seen.has(cleanId)) return;
  seen.add(cleanId);
  refs.push({ id: cleanId, name: name ? String(name) : undefined });
}

function pushAttachmentRef(refs: GalleryAttachment[], seen: Set<string>, attachment: unknown, fallbackName: string) {
  if (typeof attachment === 'string') {
    pushGalleryRef(refs, seen, attachment, fallbackName);
    return;
  }
  if (!attachment || typeof attachment !== 'object') return;

  const row = attachment as Record<string, unknown>;
  pushGalleryRef(
    refs,
    seen,
    row.id || row.attachment_id || row.file_id,
    row.original_name || row.name || row.file_name || fallbackName
  );
}

function safeFileName(value?: string) {
  const cleaned = String(value || 'syntrix-device-evidence')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
  // Semua gambar device pipeline tersimpan sebagai WebP (backend Sharp).
  // Pastikan ekstensi nama file saat simpan/unduh selalu .webp agar konsisten.
  return cleaned.toLowerCase().endsWith('.webp')
    ? cleaned
    : cleaned.replace(/\.[^/.]+$/, '') + '.webp';
}

function toWebViewImageSrc(src?: string) {
  if (!src) return '';
  return src.startsWith('file://') || src.startsWith('content://') ? Capacitor.convertFileSrc(src) : src;
}

async function buildLowQualityThumbnail(blob: Blob) {
  const sourceUrl = URL.createObjectURL(blob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Preview gambar gagal dibaca.'));
      img.src = sourceUrl;
    });
    const scale = Math.min(1, THUMBNAIL_MAX_WIDTH / image.width);
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return blob;
    context.drawImage(image, 0, 0, width, height);
    const optimized = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', THUMBNAIL_QUALITY));
    return optimized || blob;
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function loadCachedThumbnail(token: string, attachmentId: string) {
  const cached = thumbnailUrlCache.get(attachmentId);
  if (cached) return cached;
  const blob = await api.previewAttachment(token, attachmentId);
  const optimized = await buildLowQualityThumbnail(blob);
  const url = URL.createObjectURL(optimized);
  thumbnailUrlCache.set(attachmentId, url);
  return url;
}

async function loadCachedFullImage(token: string, attachmentId: string) {
  const cached = fullImageUrlCache.get(attachmentId);
  if (cached) return cached;
  const blob = await api.previewAttachment(token, attachmentId);
  const url = URL.createObjectURL(blob);
  fullImageUrlCache.set(attachmentId, url);
  return url;
}

function extractDeviceGalleryAttachments(device: DeviceItem) {
  const refs: GalleryAttachment[] = [];
  const seen = new Set<string>();

  if (Array.isArray(device.image_attachments)) {
    device.image_attachments.forEach((attachment, index) => {
      if (typeof attachment === 'string') {
        pushGalleryRef(refs, seen, attachment, `device-image-${index + 1}`);
        return;
      }
      pushGalleryRef(
        refs,
        seen,
        attachment?.id || attachment?.attachment_id,
        attachment?.original_name || attachment?.name || attachment?.file_name || `device-image-${index + 1}`
      );
    });
  }

  pushGalleryRef(refs, seen, device.image_attachment_id, 'device-image');
  return refs;
}

function extractValidationGalleryAttachments(record: ValidationRecordItem, recordIndex: number) {
  const refs: GalleryAttachment[] = [];
  const seen = new Set<string>();
  const baseName = record.validation_id || `validation-${recordIndex + 1}`;

  record.evidence_attachments?.forEach((attachment, index) => {
    pushAttachmentRef(refs, seen, attachment, `${baseName}-evidence-${index + 1}`);
  });
  pushGalleryRef(refs, seen, record.evidence_attachment_id, `${baseName}-evidence`);
  pushInspectionGalleryRefs(refs, seen, record.payload?.field_inspection || {}, baseName);

  return refs;
}

function pushInspectionGalleryRefs(refs: GalleryAttachment[], seen: Set<string>, inspection: Record<string, unknown>, baseName: string) {
  ['initial_photos', 'condition_checks'].forEach((groupKey) => {
    const group = (inspection as Record<string, unknown>)[groupKey];
    if (!group || typeof group !== 'object') return;
    Object.values(group as Record<string, unknown>).forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const row = item as Record<string, unknown>;
      const attachment = row.attachment as Record<string, unknown> | undefined;
      pushGalleryRef(refs, seen, attachment?.id || attachment?.attachment_id, attachment?.name || row.label || baseName);
    });
  });
}

function extractRequestGalleryAttachments(request: ValidationRequestItem, requestIndex: number) {
  const refs: GalleryAttachment[] = [];
  const seen = new Set<string>();
  const baseName = request.request_id || `request-${requestIndex + 1}`;

  request.evidence_attachments?.forEach((attachment, index) => {
    pushAttachmentRef(refs, seen, attachment, `${baseName}-evidence-${index + 1}`);
  });
  pushInspectionGalleryRefs(refs, seen, request.payload_snapshot?.field_inspection || {}, baseName);
  return refs;
}

function validationRequestToHistoryRecord(request: ValidationRequestItem): ValidationRecordItem {
  return {
    id: request.id,
    validation_id: request.request_id || request.id,
    status: request.current_status === 'validated' ? 'valid' : request.current_status || null,
    current_status: request.current_status || null,
    request_status: request.current_status || null,
    validated_at: request.current_status === 'validated' ? request.updated_at || request.created_at || null : null,
    validator_name: request.submitted_by_name || null,
    validator_email: request.submitted_by_email || null,
    validator_user_code: request.submitted_by_user_code || null,
    findings: request.adminregion_review_note || request.superadmin_review_note || null,
    evidence_attachments: request.evidence_attachments || [],
    payload: {
      field_validation_type: request.payload_snapshot?.field_validation_type || null,
      general_validation: request.payload_snapshot?.general_validation || {},
      technical_validation: request.payload_snapshot?.technical_validation || {},
      field_inspection: request.payload_snapshot?.field_inspection || {},
      field_validation: request.payload_snapshot?.field_validation || {},
      port_summary: request.payload_snapshot?.port_summary || null,
      device_ports: request.payload_snapshot?.device_ports || [],
    },
    created_at: request.created_at || null,
    updated_at: request.updated_at || null,
    submitted_by_name: request.submitted_by_name || null,
    submitted_by_email: request.submitted_by_email || null,
    submitted_by_user_code: request.submitted_by_user_code || null,
    adminregion_actor_name: request.adminregion_actor_name || null,
    adminregion_actor_email: request.adminregion_actor_email || null,
    adminregion_actor_user_code: request.adminregion_actor_user_code || null,
    adminregion_action_at: request.adminregion_action_at || null,
    superadmin_actor_name: request.superadmin_actor_name || null,
    superadmin_actor_email: request.superadmin_actor_email || null,
    superadmin_actor_user_code: request.superadmin_actor_user_code || null,
    superadmin_action_at: request.superadmin_action_at || null,
  };
}

function countValidationEvidence(record: ValidationRecordItem) {
  const refs: GalleryAttachment[] = [];
  const seen = new Set<string>();
  const baseName = record.validation_id || record.id || 'validation';
  record.evidence_attachments?.forEach((attachment, index) => {
    pushAttachmentRef(refs, seen, attachment, `${baseName}-evidence-${index + 1}`);
  });
  pushGalleryRef(refs, seen, record.evidence_attachment_id, `${baseName}-evidence`);
  pushInspectionGalleryRefs(refs, seen, record.payload?.field_inspection || {}, baseName);
  return refs.length;
}

export function OdpDetailView({ accessToken, device, pop, regionName, onBack }: OdpDetailViewProps) {
  const { t } = useLocale();
  const [ports, setPorts] = useState<DevicePortItem[]>([]);
  const [portCustomers, setPortCustomers] = useState<CustomerItem[]>([]);
  const [validations, setValidations] = useState<ValidationRecordItem[]>([]);
  const [requests, setRequests] = useState<ValidationRequestItem[]>([]);
  const [tenant, setTenant] = useState<TenantItem | null>(null);
  const [topologySummary, setTopologySummary] = useState<DeviceTopologySummary | null>(null);
  const [loadingContext, setLoadingContext] = useState(false);
  const [contextLoadWarning, setContextLoadWarning] = useState<string | null>(null);
  const [thumbnailUrls, setThumbnailUrls] = useState<Record<string, string>>({});
  const [fullGalleryUrls, setFullGalleryUrls] = useState<Record<string, string>>({});
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [galleryLoadWarning, setGalleryLoadWarning] = useState<string | null>(null);
  const [activeGalleryId, setActiveGalleryId] = useState<string | null>(null);
  const [showGalleryActions, setShowGalleryActions] = useState(false);
  const [galleryScrollTop, setGalleryScrollTop] = useState(0);
  const [savingGallery, setSavingGallery] = useState(false);
  const [toast, setToast] = useState<{ open: boolean; tone: AppToastTone; title: string; description?: string }>({
    open: false,
    tone: 'info',
    title: '',
  });
  const longPressTimerRef = useRef<number | null>(null);

  const deviceType = getDeviceTypeKey(device);
  const isOdp = deviceType === 'ODP';
  const usedPorts = Number(device.used_ports || 0);
  const totalPorts = Number(device.total_ports || 0);
  const idlePorts = Math.max(totalPorts - usedPorts, 0);
  const embeddedPopName = valueOf(device.pop?.pop_name || device.pop?.pop_code);
  const popName = pop ? getPopName(pop) : embeddedPopName || 'POP belum tersedia';
  const regionLabel = valueOf(regionName || device.region?.region_name || device.region?.region_code, 'Region validator');
  const location = pop ? getPopLocation(pop) : device.address || t('camera.locationUnavailable');
  const projectLabel = valueOf(
    device.project_name
      || device.project?.project_name
      || device.project_code
      || device.project?.project_code,
    ''
  );
  const latestValidation = validations[0] || null;
  const latestRequest = requests[0] || null;
  const tenantLabel = valueOf(
    device.tenant_name
      ? [device.tenant_name, device.tenant_code].filter(Boolean).join(' | ')
      : device.tenant?.tenant_name
        ? [device.tenant.tenant_name, device.tenant.tenant_code].filter(Boolean).join(' | ')
        : tenant?.tenant_name
          ? [tenant.tenant_name, tenant.tenant_code].filter(Boolean).join(' | ')
          : ''
  );
  const effectiveValidationStatus = getEffectiveValidationStatus(device, latestRequest);
  const latestFieldValidation = latestValidation?.payload?.field_validation
    || latestRequest?.payload_snapshot?.field_validation
    || {};
  const latestPortSummary = latestValidation?.payload?.port_summary || latestRequest?.payload_snapshot?.port_summary || null;
  const validationHistory = useMemo(() => {
    if (requests.length) return requests.map(validationRequestToHistoryRecord);
    return validations;
  }, [requests, validations]);
  const sortedPorts = useMemo(
    () => [...ports].sort((left, right) => Number(left.port_index || 0) - Number(right.port_index || 0)),
    [ports]
  );
  const customersById = useMemo(() => {
    const map = new Map<string, CustomerItem>();
    portCustomers.forEach((customer) => {
      if (customer.id) map.set(customer.id, customer);
      if (customer.customer_id) map.set(customer.customer_id, customer);
    });
    return map;
  }, [portCustomers]);
  const galleryAttachments = useMemo(() => {
    const approvedRequests = requests.filter((request) => String(request.current_status || '').toLowerCase() === 'validated');
    const merged = new Map<string, GalleryAttachment>();
    [
      ...extractDeviceGalleryAttachments(device),
      ...approvedRequests.flatMap((request, index) => extractRequestGalleryAttachments(request, index)),
      ...validations.flatMap((record, index) => extractValidationGalleryAttachments(record, index)),
    ].forEach((attachment) => {
      if (!attachment.id || merged.has(attachment.id)) return;
      merged.set(attachment.id, attachment);
    });
    return Array.from(merged.values());
  }, [device, requests, validations]);
  const activeGallery = activeGalleryId ? galleryAttachments.find((attachment) => attachment.id === activeGalleryId) || null : null;
  const activeGalleryIndex = activeGalleryId ? galleryAttachments.findIndex((attachment) => attachment.id === activeGalleryId) : -1;
  const galleryRowCount = Math.ceil(galleryAttachments.length / GALLERY_COLUMNS);
  const visibleGalleryRows = Math.ceil(GALLERY_VIEWPORT_HEIGHT / GALLERY_ROW_HEIGHT) + GALLERY_OVERSCAN_ROWS * 2;
  const firstGalleryRow = Math.max(0, Math.floor(galleryScrollTop / GALLERY_ROW_HEIGHT) - GALLERY_OVERSCAN_ROWS);
  const lastGalleryRow = Math.min(galleryRowCount, firstGalleryRow + visibleGalleryRows);
  const firstGalleryIndex = firstGalleryRow * GALLERY_COLUMNS;
  const lastGalleryIndex = Math.min(galleryAttachments.length, lastGalleryRow * GALLERY_COLUMNS);
  const visibleGalleryAttachments = useMemo(
    () => galleryAttachments.slice(firstGalleryIndex, lastGalleryIndex),
    [firstGalleryIndex, galleryAttachments, lastGalleryIndex]
  );
  const galleryTopSpacer = firstGalleryRow * GALLERY_ROW_HEIGHT;
  const galleryBottomSpacer = Math.max(0, (galleryRowCount - lastGalleryRow) * GALLERY_ROW_HEIGHT);

  function openGalleryAt(index: number) {
    const attachment = galleryAttachments[index];
    if (attachment && thumbnailUrls[attachment.id]) {
      setActiveGalleryId(attachment.id);
      setShowGalleryActions(false);
    }
  }

  function moveGallery(direction: -1 | 1) {
    if (!galleryAttachments.length) return;
    const currentIndex = activeGalleryIndex < 0 ? 0 : activeGalleryIndex;
    const nextIndex = (currentIndex + direction + galleryAttachments.length) % galleryAttachments.length;
    openGalleryAt(nextIndex);
  }

  function clearLongPressTimer() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function startGalleryLongPress() {
    clearLongPressTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      setShowGalleryActions(true);
      longPressTimerRef.current = null;
    }, 600);
  }

  async function saveActiveGalleryToDownloads() {
    if (!activeGallery) return;
    setSavingGallery(true);
    let src = fullGalleryUrls[activeGallery.id];
    if (!src && accessToken) {
      try {
        src = await loadCachedFullImage(accessToken, activeGallery.id);
        setFullGalleryUrls((prev) => ({ ...prev, [activeGallery.id]: src as string }));
      } catch {
        src = thumbnailUrls[activeGallery.id];
      }
    }
    src = src || thumbnailUrls[activeGallery.id];
    if (!src) {
      setSavingGallery(false);
      return;
    }

    try {
      const fileName = safeFileName(activeGallery.name || activeGallery.id);
      const blob = await fetch(src).then((response) => response.blob());
      const nativeResult = await saveImageToDevice(blob, fileName);

      if (!nativeResult) {
        const link = document.createElement('a');
        link.href = src;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setShowGalleryActions(false);
      setToast({
        open: true,
        tone: 'success',
        title: t('detail.saveSuccess'),
        description: nativeResult ? t('detail.saveSuccessDescription') : t('detail.savedToDownloads'),
      });
    } catch (error) {
      console.warn('Save image failed:', error);
      setToast({
        open: true,
        tone: 'error',
        title: t('detail.saveFailed'),
        description: t('detail.saveFailedDescription'),
      });
    } finally {
      setSavingGallery(false);
    }
  }

  const portSummary = useMemo(() => {
    if (latestPortSummary) return latestPortSummary;
    if (!ports.length) return null;
    return {
      total: ports.length,
      used: ports.filter((port) => String(port.status || '').toLowerCase() === 'used').length,
      idle: ports.filter((port) => String(port.status || 'idle').toLowerCase() === 'idle').length,
      reserved: ports.filter((port) => String(port.status || '').toLowerCase() === 'reserved').length,
      down: ports.filter((port) => ['down', 'maintenance'].includes(String(port.status || '').toLowerCase())).length,
    };
  }, [latestPortSummary, ports]);
  const topologyPortSummary = topologySummary?.ports?.summary || null;
  const topologyConnectionSummary = topologySummary?.connections?.summary || null;
  const topologyCoreSummary = topologySummary?.core_management?.summary || null;
  const topologyFiberSummary = topologySummary?.fiber_cores?.summary || null;
  const upstreamConnectionTotal = Number(topologyConnectionSummary?.total || 0);
  const assignedCustomerTotal = Number(topologyPortSummary?.assigned_customers || portCustomers.length || 0);
  const activePortTotal = Number(topologyPortSummary?.active || topologyPortSummary?.total || ports.length || 0);

  useEffect(() => {
    if (!accessToken || !device.id || !isOdp) {
      setPorts([]);
      setPortCustomers([]);
      setValidations([]);
      setRequests([]);
      setTopologySummary(null);
      setContextLoadWarning(null);
      return;
    }

    let cancelled = false;
    setLoadingContext(true);
    setContextLoadWarning(null);
    Promise.all([
      api.listDevicePorts(accessToken, { device_id: device.id, limit: 200 }),
      api.listValidations(accessToken, { entity_id: device.id, limit: 5 }),
      api.listValidationRequests(accessToken, { entity_id: device.id, limit: 5 }),
      api.listCustomers(accessToken, { region_id: device.region_id, pop_id: device.pop_id, limit: 500 }),
      api.getDeviceTopologySummary(accessToken, device.id, 200),
    ].map((task) => task.catch(() => null))).then(([portList, validationList, requestList, customerList, topologyPayload]) => {
      if (cancelled) return;
      setPorts(portList?.rows || []);
      setValidations(validationList?.rows || []);
      setRequests(requestList?.rows || []);
      setPortCustomers(customerList?.rows || []);
      setTopologySummary(topologyPayload?.data || null);
      const failedTotal = [portList, validationList, requestList, customerList, topologyPayload].filter((item) => item === null).length;
      setContextLoadWarning(failedTotal ? t('detail.partialLoadWarning') : null);
    }).finally(() => {
      if (!cancelled) setLoadingContext(false);
    });

    return () => {
      cancelled = true;
    };
  }, [accessToken, device.id, device.pop_id, device.region_id, isOdp]);

  useEffect(() => {
    if (!accessToken || !device.tenant_id || device.tenant_name || device.tenant?.tenant_name) {
      setTenant(null);
      return;
    }

    let cancelled = false;
    api.getTenant(accessToken, device.tenant_id)
      .then((response) => {
        if (!cancelled) setTenant(response.data || null);
      })
      .catch(() => {
        if (!cancelled) setTenant(null);
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken, device.tenant_id, device.tenant_name, device.tenant?.tenant_name]);

  useEffect(() => {
    if (!accessToken || !visibleGalleryAttachments.length) {
      setLoadingGallery(false);
      setGalleryLoadWarning(null);
      return;
    }

    let cancelled = false;

    async function loadGallery() {
      setLoadingGallery(true);
      setGalleryLoadWarning(null);
      const nextUrls: Record<string, string> = {};
      await Promise.all(
        visibleGalleryAttachments.map(async (attachment) => {
          try {
            const url = await loadCachedThumbnail(accessToken, attachment.id);
            nextUrls[attachment.id] = url;
          } catch {
            // Broken preview should not block the device detail screen.
          }
        })
      );
      if (cancelled) return;
      setThumbnailUrls((prev) => ({ ...prev, ...nextUrls }));
      setGalleryLoadWarning(Object.keys(nextUrls).length < visibleGalleryAttachments.length ? t('detail.galleryPartialLoadWarning') : null);
      setLoadingGallery(false);
    }

    void loadGallery();

    return () => {
      cancelled = true;
    };
  }, [accessToken, visibleGalleryAttachments]);

  useEffect(() => {
    if (!accessToken || !activeGalleryId || fullGalleryUrls[activeGalleryId]) return;

    let cancelled = false;
    loadCachedFullImage(accessToken, activeGalleryId)
      .then((url) => {
        if (!cancelled) setFullGalleryUrls((prev) => ({ ...prev, [activeGalleryId]: url }));
      })
      .catch(() => {
        // Thumbnail remains available if full-size preview cannot be loaded.
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken, activeGalleryId, fullGalleryUrls]);

  return (
    <motion.main
      key="device-detail"
      id="main-content"
      tabIndex={-1}
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-page-x app-page-bottom flex-1 space-y-6 pt-[calc(var(--safe-area-top)+0.85rem)]"
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-w-0 items-center gap-2 rounded-[var(--app-radius-control)] border border-border/60 bg-card px-3 py-2 text-xs font-medium text-muted-foreground shadow-2xs transition-[color,border-color,transform] hover:border-primary/40 hover:text-foreground active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t('asset.deviceList')}</span>
        </button>
        <StatusBadge type={toBadgeStatus(effectiveValidationStatus || device.status)} />
      </div>

      {/* Hero Card with Syntrix Vanguard Bezel */}
      <AppCard className="p-5 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-[var(--app-radius-card)] border border-primary/30 bg-primary/10 text-primary shadow-xs">
            <Cpu className="size-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-primary">
                {isOdp ? t('detail.odpDistribution') : deviceType}
              </span>
            </div>
            <h1 className="mt-0.5 break-words text-xl font-bold tracking-tight text-foreground">{getDeviceName(device)}</h1>
            <p className="break-words font-mono text-xs text-muted-foreground">{getDeviceSerial(device)}</p>
          </div>
        </div>

        {/* Port Utilization Progress Bar Tile */}
        {totalPorts > 0 ? (
          <div className="rounded-[var(--app-radius-control)] border border-border/50 bg-muted/20 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-xs font-medium text-muted-foreground">{t('detail.portUtilization')}</span>
              <span className="font-mono tabular-nums text-xs font-semibold text-foreground">
                <span className="text-emerald-700 dark:text-emerald-400">{usedPorts}</span> / {totalPorts} port ({Math.min(100, Math.round((usedPorts / totalPorts) * 100))}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60 border border-border/40">
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${Math.min(100, Math.round((usedPorts / totalPorts) * 100))}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-xs text-muted-foreground pt-0.5">
              <span>{idlePorts} {t('detail.portIdle')}</span>
              <span>{usedPorts} {t('detail.portUsed')}</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 max-[359px]:grid-cols-2">
            <InfoTile label={isOdp ? t('detail.capacity') : 'Total'} value={totalPorts || '-'} />
            <InfoTile label={isOdp ? t('detail.portActive') : t('detail.portUsed')} value={usedPorts || 0} />
            <InfoTile label={t('detail.portIdle')} value={idlePorts || 0} />
          </div>
        )}
      </AppCard>

      <DetailSection title={t('detail.qrIdentity')} description={t('detail.qrIdentityDescription')}>
        <div className="grid grid-cols-2 gap-2.5 [&>*]:min-w-0">
          <InfoTile label={t('detail.deviceType')} value={deviceType} />
          <InfoTile label={t('detail.inventoryId')} value={device.device_id || device.inventory_id} />
          <InfoTile label={t('detail.deviceName')} value={getDeviceName(device)} />
          <InfoTile label="Region" value={regionLabel} />
          <InfoTile label="POP" value={popName} />
          {projectLabel ? <InfoTile label="Project" value={projectLabel} /> : null}
        </div>
      </DetailSection>

      <DetailSection title={isOdp ? t('validation.identityTitle') : `${t('validation.identity')} ${t('app.device')}`}>
        <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
          <InfoTile label={isOdp ? t('detail.inventoryId') : t('detail.deviceId')} value={device.device_id || device.inventory_id} />
          <InfoTile label={isOdp ? 'Nama ODP Lama' : t('detail.deviceName')} value={isOdp ? valueOf(latestFieldValidation.old_device_name as string | null, device.device_name) : device.device_name} />
          {isOdp ? <InfoTile label={t('detail.newOdpName')} value={valueOf(latestFieldValidation.new_device_name as string | null)} /> : null}
          {isOdp ? <InfoTile label="Tipe ODP" value={device.odp_type || valueOf(latestFieldValidation.odp_type as string | null)} /> : null}
          {isOdp ? <InfoTile label={t('validation.installationType')} value={device.installation_type || valueOf(latestFieldValidation.installation_type as string | null)} /> : null}
          <InfoTile label={t('detail.installationDate')} value={formatRelativeDate(device.installation_date)} />
          <InfoTile label="Kategori Device" value={deviceType} />
          <InfoTile label={t('detail.assetGroup')} value={device.asset_group} />
          <InfoTile label="Status" value={device.status} />
          <InfoTile label="Validation Status" value={formatValidationStatus(effectiveValidationStatus)} />
          <InfoTile label={t('detail.validationDate')} value={formatRelativeDate(device.validation_date || device.last_validation_at)} />
        </div>
      </DetailSection>

      {contextLoadWarning ? (
        <AppAlert tone="info" className="rounded-[var(--app-radius-card)] border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold leading-relaxed text-amber-900">{contextLoadWarning}</p>
        </AppAlert>
      ) : null}

      <DetailSection title={t('detail.relationVendor')}>
        <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
          <InfoTile label="Region" value={regionLabel} />
          <InfoTile label="POP" value={popName} />
          <InfoTile label="Tenant" value={tenantLabel} />
          <InfoTile label={t('detail.manufacturer')} value={device.manufacturer_name} />
          <InfoTile label={t('detail.brand')} value={device.brand_name} />
          <InfoTile label={t('detail.model')} value={device.model_name} />
          <InfoTile label="Serial Number" value={device.serial_number} />
        </div>
      </DetailSection>

      <DetailSection title={t('detail.capacityNetwork')}>
        <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
          {!isOdp ? <InfoTile label="Management IP" value={device.management_ip} /> : null}
          {!isOdp ? <InfoTile label="Capacity Core" value={device.capacity_core} /> : null}
          {!isOdp ? <InfoTile label="Used Core" value={device.used_core} /> : null}
          <InfoTile label={isOdp ? 'Kapasitas ODP' : 'Total Ports'} value={totalPorts || '-'} />
          <InfoTile label={isOdp ? t('detail.portActive') : 'Used Ports'} value={usedPorts || 0} />
          <InfoTile label={isOdp ? t('detail.splitterCapacity') : 'Splitter Ratio'} value={device.splitter_ratio} />
          <InfoTile label="Project" value={device.project_name} />
          <InfoTile label={t('detail.assetUpdated')} value={formatRelativeDate(device.updated_at || device.created_at)} />
          <InfoTile label={t('detail.lastValidation')} value={formatRelativeDate(device.last_validation_at || device.validation_date)} />
        </div>
      </DetailSection>

      {isOdp ? (
        <DetailSection title={t('detail.topologySummary')} description={t('detail.topologySummaryDescription')}>
          <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
            <InfoTile label="Upstream Connection" value={upstreamConnectionTotal} />
            <InfoTile label="Active Ports" value={activePortTotal} />
            <InfoTile label="Assigned Customer" value={assignedCustomerTotal} />
            <InfoTile label="Core Summary" value={Number(topologyCoreSummary?.total_cores || topologyFiberSummary?.total || 0)} />
          </div>
          {loadingContext ? (
            <div className="app-surface mt-3 rounded-[var(--app-radius-card)] px-4 py-3">
              <AppLoader variant="inline" label="Memuat topology summary..." />
            </div>
          ) : null}
          {!loadingContext && !topologySummary ? (
            <div className="app-surface mt-3 rounded-[var(--app-radius-card)] px-4 py-3 text-xs font-bold text-muted-foreground">
              Topology summary belum tersedia untuk device ini.
            </div>
          ) : null}
        </DetailSection>
      ) : null}

      <DetailSection title={t('detail.location')}>
        <div className="app-surface rounded-[var(--app-radius-card)] space-y-4 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-[var(--app-radius-control)] bg-primary/10 text-primary border border-primary/20 shrink-0">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-foreground">{popName}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{location}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 [&>*]:min-w-0">
            <InfoTile label={t('detail.address')} value={device.address || location} />
            <InfoTile label="Koordinat GPS" value={device.latitude && device.longitude ? `${Number(device.latitude).toFixed(5)}, ${Number(device.longitude).toFixed(5)}` : '-'} />
          </div>

          {Number.isFinite(Number(device.latitude)) && Number.isFinite(Number(device.longitude)) && Number(device.latitude) !== 0 ? (
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/40">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${device.latitude},${device.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 items-center justify-center gap-1.5 rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 text-xs font-medium text-foreground transition-[background-color,transform] hover:bg-muted/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MapPin className="size-3 text-primary" />
                <span>Google Maps</span>
              </a>
              <a
                href={`https://waze.com/ul?ll=${device.latitude},${device.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 items-center justify-center gap-1.5 rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 text-xs font-medium text-foreground transition-[background-color,transform] hover:bg-muted/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Network className="size-3 text-cyan-700 dark:text-cyan-400" />
                <span>Waze App</span>
              </a>
            </div>
          ) : null}
        </div>
      </DetailSection>

      <DetailSection title={t('detail.miniGallery')}>
        <div className="app-surface rounded-[var(--app-radius-card)] p-4 sm:p-5">
          <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-border/40 pb-3">
            <div>
              <p className="text-xs font-bold text-foreground">{t('detail.imageAttachments')}</p>
              <p className="text-xs text-muted-foreground">{t('detail.galleryAvailable', { count: galleryAttachments.length })}</p>
            </div>
            <div className="flex size-9 items-center justify-center rounded-[var(--app-radius-control)] bg-muted/20 text-muted-foreground">
              <ImageIcon className="h-4 w-4" />
            </div>
          </div>
          {galleryAttachments.length ? (
            <div
              className="overflow-y-auto pe-1"
              style={{ maxHeight: GALLERY_VIEWPORT_HEIGHT }}
              onScroll={(event) => setGalleryScrollTop(event.currentTarget.scrollTop)}
            >
              {galleryTopSpacer ? <div style={{ height: galleryTopSpacer }} /> : null}
              <div className="grid grid-cols-3 gap-2 max-[359px]:grid-cols-2">
              {visibleGalleryAttachments.map((attachment, index) => {
                const absoluteIndex = firstGalleryIndex + index;
                const src = thumbnailUrls[attachment.id];
                return (
                  <button
                    key={attachment.id}
                    type="button"
                    onClick={() => openGalleryAt(absoluteIndex)}
                    className="overflow-hidden rounded-[var(--app-radius-control)] border border-slate-200 bg-white text-start shadow-neumorphic-light disabled:opacity-60"
                    disabled={!src}
                  >
                    {src ? (
                      <img loading="lazy" decoding="async" src={toWebViewImageSrc(src)} alt={attachment.name || `Attachment ${index + 1}`} className="h-24 w-full object-cover" />
                    ) : (
                      <div className="flex h-24 w-full items-center justify-center bg-slate-100 text-muted-foreground">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}
                    <p className="truncate px-2 py-2 text-xs font-medium text-muted-foreground">{attachment.name || `Image ${index + 1}`}</p>
                  </button>
                );
              })}
              </div>
              {galleryBottomSpacer ? <div style={{ height: galleryBottomSpacer }} /> : null}
            </div>
          ) : (
            <div className="rounded-[var(--app-radius-card)] border border-dashed border-border bg-card p-6 text-center text-muted-foreground">
              {loadingGallery ? (
                <AppLoader variant="inline" label={t('detail.miniGallery')} className="justify-center" />
              ) : (
                <>
                  <ImageIcon className="mx-auto mb-3 h-7 w-7 opacity-30" />
                  <p className="text-xs font-semibold">{t('detail.noGallery')}</p>
                </>
              )}
            </div>
          )}
          {galleryLoadWarning ? (
            <div className="mt-3 rounded-[var(--app-radius-card)] border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold leading-relaxed text-amber-900">
              {galleryLoadWarning}
            </div>
          ) : null}
        </div>
      </DetailSection>

      {isOdp ? (
        <DetailSection title={t('detail.portOdp')}>
          <div className="app-surface rounded-[var(--app-radius-card)] p-5">
            {portSummary ? (
              <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-5">
                <InfoTile label={t('detail.portTotal')} value={portSummary.total ?? '-'} className="p-3" />
                <InfoTile label={t('detail.portUsed')} value={portSummary.used ?? 0} className="p-3" />
                <InfoTile label={t('detail.portIdle')} value={portSummary.idle ?? 0} className="p-3" />
                <InfoTile label={t('detail.portReserved')} value={portSummary.reserved ?? 0} className="p-3" />
                <InfoTile label="Down" value={portSummary.down ?? 0} className="p-3" />
              </div>
            ) : (
              loadingContext ? (
                <AppLoader variant="inline" label={t('detail.portOdp')} />
              ) : (
                <p className="text-xs font-bold text-muted-foreground">{t('detail.noPort')}</p>
              )
            )}
            {sortedPorts.length ? (
              <div className="mt-4 rounded-[var(--app-radius-control)] border border-border/60 bg-card p-3">
                <div className="mb-2.5 flex items-center justify-between border-b border-border/40 pb-2">
                  <p className="text-xs font-medium text-muted-foreground">Fiber Patch Panel Matrix</p>
                  <div className="flex gap-2 text-xs font-medium">
                    <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Used</span>
                    <span className="flex items-center gap-1 text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-muted" /> Idle</span>
                    <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Reserved</span>
                    <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Down</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 min-[390px]:grid-cols-4">
                  {sortedPorts.map((port) => {
                    const status = String(port.status || 'idle').toLowerCase();
                    const customer = port.customer_id ? customersById.get(port.customer_id) : null;
                    return (
                      <div key={port.id} className={cx('rounded-[var(--app-radius-control)] border p-2.5 shadow-2xs transition-colors', getPortStatusTone(port.status))}>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-xs font-bold text-foreground truncate">{port.port_label || `#${port.port_index || '-'}`}</span>
                          <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full shadow-2xs', getPortStatusClass(port.status))} />
                        </div>
                        <p className="mt-1 text-xs font-medium text-muted-foreground truncate">{port.status || 'idle'}</p>
                        {status === 'used' ? (
                          <div className="mt-1.5 rounded-lg border border-border/40 bg-card p-1.5">
                            <p className="text-xs font-medium text-muted-foreground">CID</p>
                            <p className="font-mono text-xs font-semibold tabular-nums text-foreground truncate">{getCustomerCid(customer)}</p>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </DetailSection>
      ) : null}

      {isOdp ? (
        <DetailSection title={t('detail.history')}>
          <div className="space-y-3">
            {latestRequest ? (
              <AppAlert tone="info" className="rounded-[var(--app-radius-card)] p-4">
                <div className="flex gap-3">
                  <Network className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{t('detail.requestStatus')}</h3>
                    <p className="mt-1 text-xs font-bold leading-relaxed text-muted-foreground">
                      {latestRequest.request_id || latestRequest.id} - {latestRequest.current_status || '-'} - Update {formatRelativeDate(latestRequest.updated_at || latestRequest.created_at)}
                    </p>
                    <div className="mt-3 grid gap-1 text-xs font-medium leading-relaxed text-muted-foreground">
                      <p>Validator: <span className="font-semibold text-muted-foreground">{getActorLabel(latestRequest.submitted_by_name, latestRequest.submitted_by_email, latestRequest.submitted_by_user_code)}</span></p>
                      {latestRequest.adminregion_actor_name || latestRequest.adminregion_actor_email ? (
                        <p>Adminregion: <span className="font-semibold text-muted-foreground">{getActorLabel(latestRequest.adminregion_actor_name, latestRequest.adminregion_actor_email, latestRequest.adminregion_actor_user_code)}</span>{latestRequest.adminregion_action_at ? ` - ${formatRelativeDate(latestRequest.adminregion_action_at)}` : ''}</p>
                      ) : null}
                      {latestRequest.superadmin_actor_name || latestRequest.superadmin_actor_email ? (
                        <p>Superadmin: <span className="font-semibold text-muted-foreground">{getActorLabel(latestRequest.superadmin_actor_name, latestRequest.superadmin_actor_email, latestRequest.superadmin_actor_user_code)}</span>{latestRequest.superadmin_action_at ? ` - ${formatRelativeDate(latestRequest.superadmin_action_at)}` : ''}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </AppAlert>
            ) : null}
            {validationHistory.length ? (
              validationHistory.map((record) => (
                <div key={record.id} className="rounded-[var(--app-radius-card)] border border-border bg-card p-4 shadow-liquid">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{record.validation_id || record.id}</p>
                      <p className="mt-1 text-xs font-bold text-muted-foreground">{formatRelativeDate(record.validated_at || record.created_at)}</p>
                      <p className="mt-1 text-xs font-semibold text-muted-foreground">
                        {t('detail.validator')}: {getValidatorLabel(record)}
                      </p>
                      {record.adminregion_actor_name || record.adminregion_actor_email ? (
                        <p className="mt-1 text-xs font-medium text-muted-foreground">
                          Adminregion: <span className="font-semibold text-muted-foreground">{getActorLabel(record.adminregion_actor_name, record.adminregion_actor_email, record.adminregion_actor_user_code)}</span>
                          {record.adminregion_action_at ? ` - ${formatRelativeDate(record.adminregion_action_at)}` : ''}
                        </p>
                      ) : null}
                      {record.superadmin_actor_name || record.superadmin_actor_email ? (
                        <p className="mt-1 text-xs font-medium text-muted-foreground">
                          Superadmin: <span className="font-semibold text-muted-foreground">{getActorLabel(record.superadmin_actor_name, record.superadmin_actor_email, record.superadmin_actor_user_code)}</span>
                          {record.superadmin_action_at ? ` - ${formatRelativeDate(record.superadmin_action_at)}` : ''}
                        </p>
                      ) : null}
                    </div>
                    <StatusBadge type={toBadgeStatus(record.status || record.request_status)} />
                  </div>
                  {record.findings ? <p className="mt-3 text-xs font-bold leading-relaxed text-muted-foreground">{record.findings}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-muted-foreground">
                    <span>Type {valueOf(record.payload?.field_validation_type, deviceType)}</span>
                    <span>Evidence {countValidationEvidence(record)}</span>
                    <span>Total {record.payload?.port_summary?.total ?? '-'}</span>
                    <span>Used {record.payload?.port_summary?.used ?? '-'}</span>
                    <span>Idle {record.payload?.port_summary?.idle ?? '-'}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[var(--app-radius-card)] border border-dashed border-border bg-card p-6 text-center text-muted-foreground">
                {loadingContext ? (
                  <AppLoader variant="inline" label={t('detail.history')} className="justify-center" />
                ) : (
                  <>
                    <History className="mx-auto mb-3 h-7 w-7 opacity-30" />
                    <p className="text-xs font-semibold">{t('detail.noHistory')}</p>
                  </>
                )}
              </div>
            )}
          </div>
        </DetailSection>
      ) : null}

      <AppAlert tone="info" className="rounded-[var(--app-radius-card)] p-4">
        <div className="flex gap-3">
          <Network className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <h3 className="text-sm font-semibold text-foreground">{t('detail.readOnly')}</h3>
            <p className="mt-1 text-xs font-bold leading-relaxed text-muted-foreground">
              {t('detail.readOnlyDescription')}
            </p>
          </div>
        </div>
      </AppAlert>

      {isOdp && device.validation_status === 'valid' ? (
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
          {t('detail.validatedOdp')}
        </div>
      ) : null}

      {activeGallery && (fullGalleryUrls[activeGallery.id] || thumbnailUrls[activeGallery.id]) ? (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/85 p-5 backdrop-blur-md">
          <button type="button" className="absolute inset-0" onClick={() => setActiveGalleryId(null)} aria-label={t('detail.closeGallery')} />
          <div className="relative w-full max-w-sm overflow-hidden rounded-[2rem] border border-white/15 bg-slate-950 shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveGalleryId(null)}
              className="absolute end-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-[var(--app-radius-control)] bg-white/90 text-slate-900 shadow-lg"
              aria-label={t('detail.closePreview')}
            >
              <X className="h-5 w-5" />
            </button>
            {galleryAttachments.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => moveGallery(-1)}
                  className="absolute start-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[var(--app-radius-control)] bg-white/90 text-slate-900 shadow-lg"
                  aria-label={t('validation.previous')}
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => moveGallery(1)}
                  className="absolute end-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[var(--app-radius-control)] bg-white/90 text-slate-900 shadow-lg"
                  aria-label={t('validation.next')}
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            ) : null}
            <img
              src={toWebViewImageSrc(fullGalleryUrls[activeGallery.id] || thumbnailUrls[activeGallery.id])}
              alt={activeGallery.name || t('detail.gallery')}
              className="max-h-[70vh] supports-[height:100dvh]:max-h-[70dvh] w-full select-none object-contain"
              onPointerDown={startGalleryLongPress}
              onPointerUp={clearLongPressTimer}
              onPointerCancel={clearLongPressTimer}
              onPointerLeave={clearLongPressTimer}
              onContextMenu={(event) => {
                event.preventDefault();
                setShowGalleryActions(true);
              }}
            />
            <div className="bg-card px-4 py-3">
              <p className="truncate text-sm font-semibold text-foreground">{activeGallery.name || activeGallery.id}</p>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                {t('detail.deviceGallery')} {activeGalleryIndex >= 0 ? `${activeGalleryIndex + 1}/${galleryAttachments.length}` : ''}
              </p>
            </div>
          </div>
          {showGalleryActions ? (
            <div className="fixed inset-x-5 bottom-6 z-[170] rounded-[var(--app-radius-sheet)] border border-border/60 bg-card p-4 shadow-2xl">
              <p className="px-2 text-sm font-semibold text-foreground">{t('detail.galleryActions')}</p>
              <p className="px-2 pt-1 text-xs font-medium text-muted-foreground">{t('detail.galleryActionsDescription')}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowGalleryActions(false)}
                  className="rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3 text-sm font-medium text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t('about.close')}
                </button>
                <button
                  type="button"
                  onClick={() => void saveActiveGalleryToDownloads()}
                  disabled={savingGallery}
                  className="inline-flex items-center justify-center gap-2 rounded-[var(--app-radius-control)] bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-colors disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Download className="h-4 w-4" />
                  {savingGallery ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
      <AppToast
        open={toast.open}
        tone={toast.tone}
        title={toast.title}
        description={toast.description}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </motion.main>
  );
}

