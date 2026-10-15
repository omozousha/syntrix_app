import type { DeviceItem } from '../services/api';

export const VALIDATION_PAGE_SIZE = 5;

export function formatValidationLabel(status?: string | null) {
  const normalized = String(status || 'unvalidated').toLowerCase();
  if (!normalized || normalized === 'unvalidated') return 'Belum Validasi';
  if (normalized === 'valid') return 'Valid';
  if (normalized === 'invalid') return 'Tidak Valid';
  if (normalized.includes('reject')) return 'Ditolak';
  if (['draft', 'pending', 'pending_async'].includes(normalized)) return 'Pending Approval';
  return normalized.replace(/_/g, ' ');
}

export function isValidationQueueStatus(status?: string | null) {
  const normalized = String(status || 'unvalidated').toLowerCase();
  return !normalized || normalized === 'unvalidated' || normalized.includes('reject') || normalized === 'invalid';
}

export function isRecentValidationStatus(status?: string | null) {
  const normalized = String(status || '').toLowerCase();
  return normalized === 'valid' || ['draft', 'pending', 'pending_async'].includes(normalized);
}

export function getValidationTimestamp(device: DeviceItem) {
  return device.last_validation_at || device.validation_date || device.updated_at || '';
}

export function matchesValidationKeyword(device: DeviceItem, keyword: string) {
  if (!keyword) return true;
  return [
    device.id,
    device.device_id,
    device.device_code,
    device.device_name,
    device.inventory_id,
    device.serial_number,
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(keyword));
}
