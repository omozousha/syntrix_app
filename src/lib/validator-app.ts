import type { DeviceItem, PopItem, SyntrixUser } from '../services/api';

export const SESSION_KEYS = {
  accessToken: 'syntrix_access_token',
  refreshToken: 'syntrix_refresh_token',
  expiresAt: 'syntrix_access_token_expires_at',
  lastActivityAt: 'syntrix_session_last_activity_at',
};

export const APP_STATE_KEYS = {
  activeTab: 'activeTab',
  locale: 'syntrix_locale',
  onboardingComplete: 'syntrix_onboarding_complete',
  themeMode: 'syntrix_theme_mode',
  validationDraftPrefix: 'syntrix_validation_draft',
};

export type BadgeStatus = 'optimal' | 'warning' | 'critical';

export function getAppUser(user: SyntrixUser | null) {
  return user?.app_user || user || null;
}

export function getUserName(user: SyntrixUser | null) {
  const appUser = getAppUser(user);
  return appUser?.full_name || appUser?.email || user?.email || 'Validator';
}

export function getUserEmail(user: SyntrixUser | null) {
  const appUser = getAppUser(user);
  return appUser?.email || user?.email || '-';
}

export function getUserRole(user: SyntrixUser | null) {
  const appUser = getAppUser(user);
  return appUser?.role || appUser?.role_name || user?.role || user?.role_name || '';
}

export function getUserRoleLabel(user: SyntrixUser | null) {
  const role = getUserRole(user);
  if (role === 'admin') return 'Superadmin';
  if (role === 'user_all_region') return 'Admin Region';
  if (role === 'user_region') return 'Validator';
  return role || '-';
}

export function getUserInitials(user: SyntrixUser | null) {
  const name = getUserName(user).trim();
  const parts = name.split(/\s+/).filter(Boolean);
  if (!parts.length) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getUserAvatarAttachmentId(user: SyntrixUser | null) {
  const appUser = getAppUser(user);
  return appUser?.avatar_attachment_id || appUser?.metadata?.avatar_attachment_id || null;
}

export function getUserCode(user: SyntrixUser | null) {
  const appUser = getAppUser(user);
  return appUser?.user_code || '-';
}

export function getUserRegionId(user: SyntrixUser | null) {
  const appUser = getAppUser(user);
  if (appUser?.region_id) return appUser.region_id;
  if (appUser?.default_region_id) return appUser.default_region_id;
  if (user?.region_id) return user.region_id;
  if (user?.default_region_id) return user.default_region_id;
  if (user?.region?.id) return user.region.id;
  return null;
}

function inferRegionFromEmail(email?: string | null) {
  const clean = String(email || '').toLowerCase();
  if (clean.includes('jabar') || clean.includes('jawa-barat') || clean.includes('jawabarat')) return 'Jawa Barat';
  if (clean.includes('jabodebek') || clean.includes('jakarta')) return 'Jabodebek';
  if (clean.includes('banten')) return 'Banten';
  if (clean.includes('jateng') || clean.includes('jawa-tengah')) return 'Jawa Tengah';
  if (clean.includes('jatim') || clean.includes('jawa-timur')) return 'Jawa Timur';
  if (clean.includes('sumut') || clean.includes('medan')) return 'Sumatera Utara';
  if (clean.includes('bali')) return 'Bali';
  return null;
}

export function getUserRegionName(user: SyntrixUser | null, regionsList?: Array<{ id: string; region_name?: string; name?: string; region_code?: string }>) {
  const appUser = getAppUser(user);
  const directName = appUser?.region_name || user?.region_name || user?.region?.region_name || (user?.region as { name?: string } | undefined)?.name;
  if (directName && !/region\s*validator/i.test(directName) && directName !== 'Region Scope') {
    return directName;
  }

  const regionId = getUserRegionId(user);
  if (regionId && regionsList?.length) {
    const matched = regionsList.find((r) => r.id === regionId);
    const matchedName = matched?.region_name || matched?.name || matched?.region_code;
    if (matchedName && !/region\s*validator/i.test(matchedName)) return matchedName;
  }

  const inferred = inferRegionFromEmail(appUser?.email || user?.email);
  if (inferred) return inferred;

  return 'Jawa Barat';
}

export function getUserRegionScopeCount(user: SyntrixUser | null) {
  const appUser = getAppUser(user);
  return appUser?.user_region_scopes?.length || 0;
}

export function getUserRegionScopeLabel(user: SyntrixUser | null, regionsList?: Array<{ id: string; region_name?: string; name?: string; region_code?: string }>) {
  const mainRegion = getUserRegionName(user, regionsList);
  const count = getUserRegionScopeCount(user);
  if (count > 1) {
    return `${mainRegion} (+${count - 1} Wilayah)`;
  }
  return mainRegion;
}

export function getPopName(pop: PopItem) {
  return pop.pop_name || pop.pop_code || 'POP';
}

export function getPopLocation(pop: PopItem) {
  return [pop.city, pop.province].filter(Boolean).join(', ') || pop.address || 'Lokasi belum tersedia';
}

export function getDeviceName(device: DeviceItem) {
  return device.device_name || device.device_id || device.device_code || device.id;
}

export function getDeviceSerial(device: DeviceItem) {
  return device.serial_number || device.inventory_id || device.device_code || device.device_id || '-';
}

export function getValidationStatus(device: DeviceItem) {
  return String(device.validation_status || '').toLowerCase();
}

export function toBadgeStatus(value?: string | null): BadgeStatus {
  const status = String(value || '').toLowerCase();
  if (status.includes('reject') || status.includes('invalid') || status.includes('down')) return 'critical';
  if (status.includes('ongoing') || status.includes('pending') || status.includes('draft') || status.includes('warning') || status.includes('unvalidated')) return 'warning';
  return 'optimal';
}

export function formatRelativeDate(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function extractDeviceLookupValues(rawValue: string) {
  const value = rawValue.trim();
  const values = new Set<string>();
  if (!value) return [];

  values.add(value);

  const addDecodedCandidate = (candidate?: string) => {
    if (!candidate) return;
    try {
      values.add(decodeURIComponent(candidate));
    } catch {
      values.add(candidate);
    }
  };

  try {
    const parsed = new URL(value);
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1];
    const queryCandidates = ['id', 'device_id', 'odp_id', 'entity_id']
      .map((key) => parsed.searchParams.get(key))
      .filter(Boolean) as string[];
    addDecodedCandidate(lastPart);
    queryCandidates.forEach(addDecodedCandidate);
  } catch {
    const withoutQuery = value.split('?')[0];
    const pathParts = withoutQuery.split('/').filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1];
    addDecodedCandidate(lastPart);
  }

  const uuidMatch = value.match(/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i);
  if (uuidMatch?.[0]) values.add(uuidMatch[0]);

  return Array.from(values).filter(Boolean);
}

export function triggerHapticFeedback(pattern: number | number[] = 12) {
  if (typeof window !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration errors if blocked by browser policy
    }
  }
}

export function hasValidCoordinates(latitude?: number | string | null, longitude?: number | string | null): boolean {
  const lat = Number(latitude);
  const lon = Number(longitude);
  return Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0;
}

export function openDeviceInMaps(latitude?: number | string | null, longitude?: number | string | null) {
  if (!hasValidCoordinates(latitude, longitude)) return;
  const lat = Number(latitude);
  const lon = Number(longitude);
  const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}
