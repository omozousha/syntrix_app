/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, type DeviceItem, type PopItem, type RegionItem, type SyntrixUser, type UserNotificationItem, type ValidatorValidationHistoryItem } from './services/api';
import { App as CapacitorApp } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import { AssetBrowserView } from './components/asset-browser-view';
import { AppBottomNav } from './components/app-bottom-nav';
import { AppLoader } from './components/app-loader';
import { AppTopBar } from './components/app-top-bar';
import { AboutView } from './components/about-view';
import { DashboardHomeView } from './components/dashboard-home-view';
import { LoginPage } from './components/login-page';
import { OnboardingView } from './components/onboarding-view';
import { ProfileView } from './components/profile-view';
import { RegionMismatchScreen } from './components/region-mismatch-screen';
import { SettingsView } from './components/settings-view';
import { ValidationHistoryView } from './components/validation-history-view';
import type { AppNotification } from './components/notification-panel';
import { ActivityDialog } from './components/ui/activity-dialog';
import { useEscapeKey, useFocusTrap } from './components/ui/app-ui';
import { AppToast, type AppToastTone } from './components/ui/app-toast';
import { type AppLocale, isAppLocale, LocaleProvider, translate } from './lib/locale';
import { isIOS } from './lib/platform';
import { scrollToScreenTop } from './lib/scroll';
import { ensureDndBypassNotificationChannel } from './lib/notification-policy';
import { presentLocalNotification, setupPushNotifications, unregisterPushNotifications } from './lib/push-notification-client';
import { isValidationQueueStatus } from './lib/validation-priority';
import { Network as CapNetwork } from '@capacitor/network';
import { countOfflineValidationItems, flushOfflineValidationQueue } from './lib/offline-storage';
import {
  APP_STATE_KEYS,
  SESSION_KEYS,
  extractDeviceLookupValues,
  getDeviceName,
  getPopLocation,
  getPopName,
  getUserRegionId,
  getUserRegionName,
  getUserRole,
  getValidationStatus,
} from './lib/validator-app';

const SESSION_IDLE_TIMEOUT_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_REFRESH_SKEW_MS = 60 * 1000;
export type ThemeMode = 'system' | 'light' | 'dark';
const OdpDetailView = lazy(() => import('./components/odp-detail-view').then((module) => ({ default: module.OdpDetailView })));
const QRScanner = lazy(() => import('./components/qr-scanner').then((module) => ({ default: module.QRScanner })));
const ValidationForm = lazy(() => import('./components/validation-form').then((module) => ({ default: module.ValidationForm })));

function extractQrDeepLinkResult(url?: string | null) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'io.syntrixone.app:' && parsed.hostname === 'field' && parsed.pathname.startsWith('/odp/')) {
      return decodeURIComponent(parsed.pathname.replace(/^\/odp\//, '').split('/')[0] || '');
    }
    if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.pathname.includes('/field/odp/')) {
      return decodeURIComponent(parsed.pathname.split('/field/odp/')[1]?.split('/')[0] || '');
    }
  } catch {
    return '';
  }
  return '';
}

function getDeviceTypeKey(device: DeviceItem) {
  return String(device.device_type_key || device.asset_group || 'DEVICE').toUpperCase();
}

function formatLastSync(value?: number) {
  if (!value) return 'Not synced yet';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));
}

function formatScanResultPreview(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '-';

  try {
    const url = new URL(trimmed);
    const lastPath = url.pathname.split('/').filter(Boolean).pop();
    return lastPath || url.hostname;
  } catch {
    return trimmed.length > 42 ? `${trimmed.slice(0, 39)}...` : trimmed;
  }
}

function formatNotificationTime(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function toNotificationTone(item: UserNotificationItem): AppNotification['type'] {
  const key = `${item.notification_type || ''} ${item.title || ''} ${item.body || ''}`.toLowerCase();
  if (key.includes('reject') || key.includes('tolak') || key.includes('gagal')) return 'critical';
  if (key.includes('pending') || key.includes('review') || key.includes('baru') || key.includes('task')) return 'warning';
  return 'optimal';
}

const pageTransition = { duration: 0.15, ease: 'easeOut' } as const;
const slidePageIn = { opacity: 1 } as const;

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

function getSystemPrefersDark() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

const FiberValidationApp = () => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<SyntrixUser | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isOnboardingComplete, setIsOnboardingComplete] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [locale, setLocale] = useState<AppLocale>('en');
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [pendingQrDeepLink, setPendingQrDeepLink] = useState('');
  const [toast, setToast] = useState<{ open: boolean; tone: AppToastTone; title: string; description?: string }>({
    open: false,
    tone: 'info',
    title: '',
  });
  const [scanDialog, setScanDialog] = useState<{ open: boolean; title: string; description?: string }>({
    open: false,
    title: '',
  });
  const [scanLoading, setScanLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const queryClient = useQueryClient();
  const [pullDistance, setPullDistance] = useState(0);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const [validationBackConfirmOpen, setValidationBackConfirmOpen] = useState(false);
  useEscapeKey(() => setValidationBackConfirmOpen(false), validationBackConfirmOpen);
  const backConfirmRef = useFocusTrap<HTMLDivElement>(validationBackConfirmOpen);
  const [currentView, setCurrentView] = useState<'main' | 'detail' | 'validation' | 'region-mismatch'>('main');
  const [assetSearch, setAssetSearch] = useState('');
  const [selectedPop, setSelectedPop] = useState<PopItem | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<DeviceItem | null>(null);
  const [regionMismatchDevice, setRegionMismatchDevice] = useState<DeviceItem | null>(null);
  const [selectedAssetDeviceType, setSelectedAssetDeviceType] = useState<string | null>(null);
  const [deviceStatusFilter, setDeviceStatusFilter] = useState<'all' | 'queue' | 'unvalidated' | 'pending' | 'valid' | 'rejected'>('all');
  const [pops, setPops] = useState<PopItem[]>([]);
  const [odpDevices, setOdpDevices] = useState<DeviceItem[]>([]);
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const lastBackPressRef = useRef(0);
  const appIsActiveRef = useRef(true);
  const lastActivityPersistedRef = useRef(0);
  const scanLookupInFlightRef = useRef(false);

  const viewTitleKey = `${activeTab}|${currentView}|${selectedPop?.id ?? ''}|${selectedAssetDeviceType ?? ''}|${selectedDevice?.id ?? ''}|${accessToken ? 'in' : 'out'}|${isOnboardingComplete ? 'done' : 'todo'}`;

  useEffect(() => {
    const appName = 'Syntrix-One';
    let title = appName;
    if (!accessToken || !currentUser) {
      title = `${translate(locale, 'login.login')} · ${appName}`;
    } else if (!isOnboardingComplete) {
      title = `${translate(locale, 'onboarding.fieldValidator')} · ${appName}`;
    } else if (currentView === 'validation' && selectedDevice) {
      title = `${getDeviceName(selectedDevice)} · ${appName}`;
    } else if (currentView === 'detail' && selectedDevice) {
      title = `${getDeviceName(selectedDevice)} · ${appName}`;
    } else if (currentView === 'region-mismatch' && regionMismatchDevice) {
      title = `${getDeviceName(regionMismatchDevice)} · ${appName}`;
    } else if (activeTab === 'assets') {
      title = selectedAssetDeviceType && selectedPop
        ? `${selectedAssetDeviceType} · ${getPopName(selectedPop)} · ${appName}`
        : selectedPop
          ? `${getPopName(selectedPop)} · ${translate(locale, 'asset.overview')} · ${appName}`
          : `${translate(locale, 'asset.overview')} · ${appName}`;
    } else if (activeTab === 'profile') {
      title = `${translate(locale, 'profile.title')} · ${appName}`;
    } else if (activeTab === 'history') {
      title = `${translate(locale, 'validation.history')} · ${appName}`;
    } else if (activeTab === 'settings') {
      title = `${translate(locale, 'settings.title')} · ${appName}`;
    } else if (activeTab === 'about') {
      title = `${translate(locale, 'about.title')} · ${appName}`;
    } else {
      title = `${translate(locale, 'app.dashboard')} · ${appName}`;
    }
    document.title = title;
  }, [viewTitleKey, locale, accessToken, currentUser, isOnboardingComplete, currentView, selectedDevice, regionMismatchDevice, activeTab, selectedPop, selectedAssetDeviceType]);

  useEffect(() => {
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [viewTitleKey]);

  // --- Capacitor Integration ---
  const touchSessionActivity = useCallback(async (options?: { force?: boolean }) => {
    const now = Date.now();
    if (!options?.force && now - lastActivityPersistedRef.current < 30_000) return;
    lastActivityPersistedRef.current = now;
    await Preferences.set({ key: SESSION_KEYS.lastActivityAt, value: String(now) });
  }, []);

  const showToast = useCallback((tone: AppToastTone, title: string, description?: string) => {
    setToast({ open: true, tone, title, description });
  }, []);

  const closeToast = useCallback(() => {
    setToast((prev) => ({ ...prev, open: false }));
  }, []);

  const showScanDialog = useCallback((title: string, description?: string) => {
    setScanDialog({ open: true, title, description });
  }, []);

  const closeScanDialog = useCallback(() => {
    setScanDialog((prev) => ({ ...prev, open: false }));
  }, []);

  const updateThemeMode = useCallback(async (nextMode: ThemeMode) => {
    setThemeMode(nextMode);
    await Preferences.set({ key: APP_STATE_KEYS.themeMode, value: nextMode });
  }, []);

  const updateLocale = useCallback(async (nextLocale: AppLocale) => {
    setLocale(nextLocale);
    await Preferences.set({ key: APP_STATE_KEYS.locale, value: nextLocale });
  }, []);

  const persistSession = useCallback(async (session: { accessToken: string; refreshToken?: string; expiresIn?: number }) => {
    await Promise.all([
      Preferences.set({ key: SESSION_KEYS.accessToken, value: session.accessToken }),
      Preferences.set({ key: SESSION_KEYS.refreshToken, value: session.refreshToken || '' }),
      Preferences.set({
        key: SESSION_KEYS.expiresAt,
        value: String(Date.now() + (session.expiresIn || 3600) * 1000),
      }),
      touchSessionActivity({ force: true }),
    ]);
  }, [touchSessionActivity]);

  const refreshStoredSession = useCallback(async (refreshToken: string) => {
    const refreshed = await api.refreshSession(refreshToken);
    const session = refreshed.data || {};
    const nextToken = session.accessToken || session.access_token;
    const nextRefreshToken = session.refreshToken || session.refresh_token || refreshToken;
    const expiresIn = session.accessTokenExpiresIn || session.expires_in || 3600;
    if (!nextToken) {
      throw new Error('Refresh token tidak mengembalikan access token.');
    }
    await persistSession({ accessToken: nextToken, refreshToken: nextRefreshToken, expiresIn });
    return nextToken;
  }, [persistSession]);

  useEffect(() => {
    void ensureDndBypassNotificationChannel('syntrix_high_priority').catch(() => undefined);
  }, []);

  useEffect(() => {
    let networkHandler: any;

    const checkOfflineStatus = async () => {
      const status = await CapNetwork.getStatus();
      setIsOfflineMode(!status.connected);
      const count = await countOfflineValidationItems();
      setOfflineQueueCount(count);

      if (status.connected && count > 0 && accessToken) {
        showToast('info', 'Auto-Sync Aktif', `Mengirim ${count} validasi offline ke server...`);
        const { success, failed } = await flushOfflineValidationQueue(accessToken);
        const remaining = await countOfflineValidationItems();
        setOfflineQueueCount(remaining);
        if (success > 0) {
          showToast('success', 'Auto-Sync Berhasil', `${success} validasi offline berhasil terkirim.`);
          void validatorScopeQuery.refetch();
          void validationHistoryQuery.refetch();
        }
        if (failed > 0) {
          showToast('warning', 'Auto-Sync Parsial', `${failed} validasi akan dicoba ulang saat koneksi stabil.`);
        }
      }
    };

    void checkOfflineStatus();

    CapNetwork.addListener('networkStatusChange', (status) => {
      setIsOfflineMode(!status.connected);
      void checkOfflineStatus();
    }).then((h) => {
      networkHandler = h;
    });

    return () => {
      if (networkHandler) networkHandler.remove();
    };
  }, [accessToken, showToast]);

  useEffect(() => {
    let isDisposed = false;
    let removeUrlListener: (() => void) | undefined;

    const handleAppUrl = (url?: string | null) => {
      const qrResult = extractQrDeepLinkResult(url);
      if (qrResult) {
        setAuthError('');
        setIsProfileOpen(false);
        setIsNotificationOpen(false);
        setIsScannerOpen(false);
        setActiveTab('home');
        setPendingQrDeepLink(qrResult);
        return;
      }

      if (!String(url || '').startsWith('io.syntrixone.app://login')) return;
      setAuthError('');
      setIsProfileOpen(false);
      setIsNotificationOpen(false);
      setIsScannerOpen(false);
      setCurrentView('main');
      setActiveTab('home');
    };

    CapacitorApp.getLaunchUrl().then((launchUrl) => {
      if (!isDisposed) handleAppUrl(launchUrl?.url);
    }).catch(() => undefined);

    CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      handleAppUrl(url);
    }).then((listener) => {
      if (isDisposed) {
        listener.remove();
        return;
      }
      removeUrlListener = () => listener.remove();
    });

    return () => {
      isDisposed = true;
      removeUrlListener?.();
    };
  }, []);

  useEffect(() => {
    const loadState = async () => {
      const { value: savedOnboarding } = await Preferences.get({ key: APP_STATE_KEYS.onboardingComplete });
      const { value: savedLocale } = await Preferences.get({ key: APP_STATE_KEYS.locale });
      const { value: savedThemeMode } = await Preferences.get({ key: APP_STATE_KEYS.themeMode });
      const { value: savedToken } = await Preferences.get({ key: SESSION_KEYS.accessToken });
      const { value: savedRefreshToken } = await Preferences.get({ key: SESSION_KEYS.refreshToken });
      const { value: savedExpiresAt } = await Preferences.get({ key: SESSION_KEYS.expiresAt });
      const { value: savedLastActivityAt } = await Preferences.get({ key: SESSION_KEYS.lastActivityAt });
      setIsOnboardingComplete(savedOnboarding === 'true');
      if (isAppLocale(savedLocale)) {
        setLocale(savedLocale);
      }
      if (isThemeMode(savedThemeMode)) {
        setThemeMode(savedThemeMode);
      }
      await Preferences.remove({ key: APP_STATE_KEYS.activeTab });
      setActiveTab('home');
      setCurrentView('main');
      if (!savedToken) {
        setIsBootstrapping(false);
        return;
      }

      try {
        const lastActivityAt = Number(savedLastActivityAt || 0);
        if (lastActivityAt && Date.now() - lastActivityAt > SESSION_IDLE_TIMEOUT_MS) {
          await clearSession();
          setAuthError(translate(locale, 'session.expiredIdle'));
          return;
        }

        let activeToken = savedToken;
        const expiresAt = Number(savedExpiresAt || 0);
        if (expiresAt && expiresAt - Date.now() <= TOKEN_REFRESH_SKEW_MS) {
          if (!savedRefreshToken) {
            await clearSession();
            setAuthError(translate(locale, 'session.expired'));
            return;
          }
          activeToken = await refreshStoredSession(savedRefreshToken);
        }

        let me;
        try {
          me = await api.getMe(activeToken);
        } catch (error) {
          if (error instanceof ApiError && error.status === 401 && savedRefreshToken) {
            activeToken = await refreshStoredSession(savedRefreshToken);
            me = await api.getMe(activeToken);
          } else {
            throw error;
          }
        }
        if (getUserRole(me.data) !== 'user_region') {
          await clearSession();
          setAuthError(translate(locale, 'session.roleOnly'));
          return;
        }
        await touchSessionActivity({ force: true });
        setAccessToken(activeToken);
        setCurrentUser(me.data);
      } catch (error) {
        console.error('Session restore failed:', error);
        await clearSession();
        if (error instanceof ApiError && error.status === 401) {
          setAuthError(translate(locale, 'session.expired'));
        } else {
          setAuthError(translate(locale, 'session.restoreFailed'));
        }
      } finally {
        setIsBootstrapping(false);
      }
    };
    loadState();
  }, [locale, refreshStoredSession, touchSessionActivity]);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const nextIsDark = themeMode === 'dark' || (themeMode === 'system' && getSystemPrefersDark());
      const style = document.createElement('style');
      style.append(document.createTextNode('*,*::before,*::after{transition:none !important}'));
      document.head.append(style);
      setIsDarkTheme(nextIsDark);
      document.documentElement.dataset.appTheme = nextIsDark ? 'dark' : 'light';
      document.documentElement.style.colorScheme = nextIsDark ? 'dark' : 'light';
      void document.body.offsetHeight;
      requestAnimationFrame(() => requestAnimationFrame(() => style.remove()));
    };

    applyTheme();
    if (themeMode !== 'system' || !mediaQuery) return undefined;

    mediaQuery.addEventListener('change', applyTheme);
    return () => mediaQuery.removeEventListener('change', applyTheme);
  }, [themeMode]);

  const ensureMobileSession = useCallback(async (options?: { touchActivity?: boolean }) => {
    if (!accessToken) return;

    const [{ value: savedRefreshToken }, { value: savedExpiresAt }, { value: savedLastActivityAt }] = await Promise.all([
      Preferences.get({ key: SESSION_KEYS.refreshToken }),
      Preferences.get({ key: SESSION_KEYS.expiresAt }),
      Preferences.get({ key: SESSION_KEYS.lastActivityAt }),
    ]);

    const lastActivityAt = Number(savedLastActivityAt || 0);
    if (lastActivityAt && Date.now() - lastActivityAt > SESSION_IDLE_TIMEOUT_MS) {
      await clearSession();
      setAccessToken(null);
      setCurrentUser(null);
      setPops([]);
      setOdpDevices([]);
      setSelectedPop(null);
      setSelectedDevice(null);
      setRegionMismatchDevice(null);
      setCurrentView('main');
      setAuthError(translate(locale, 'session.expiredIdle'));
      showToast('warning', translate(locale, 'session.expired'), translate(locale, 'session.expiredToast'));
      return;
    }

    const expiresAt = Number(savedExpiresAt || 0);
    if (expiresAt && expiresAt - Date.now() <= TOKEN_REFRESH_SKEW_MS && savedRefreshToken) {
      try {
        const nextToken = await refreshStoredSession(savedRefreshToken);
        setAccessToken(nextToken);
      } catch (error) {
        console.warn('Session refresh failed:', error);
        await handleSessionExpired();
        return;
      }
    }

    if (options?.touchActivity) {
      await touchSessionActivity({ force: true });
    }
  }, [accessToken, locale, refreshStoredSession, showToast, touchSessionActivity]);

  useEffect(() => {
    if (!accessToken) return;
    const intervalId = window.setInterval(() => {
      if (appIsActiveRef.current) void ensureMobileSession();
    }, 60_000);

    let isDisposed = false;
    let removeAppStateListener: (() => void) | undefined;

    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      appIsActiveRef.current = isActive;
      if (isActive) void ensureMobileSession({ touchActivity: true });
    }).then((listener) => {
      if (isDisposed) {
        listener.remove();
        return;
      }
      removeAppStateListener = () => listener.remove();
    });

    return () => {
      isDisposed = true;
      window.clearInterval(intervalId);
      removeAppStateListener?.();
    };
  }, [accessToken, ensureMobileSession]);

  useEffect(() => {
    if (!accessToken) return;
    const markActivity = () => {
      void touchSessionActivity();
    };

    window.addEventListener('pointerdown', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity);

    return () => {
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
    };
  }, [accessToken, touchSessionActivity]);

  const currentRegionId = currentUser ? getUserRegionId(currentUser) : null;
  const currentUserRole = currentUser ? getUserRole(currentUser) : '';
  const isValidatorAccount = currentUserRole === 'user_region';
  const validatorScopeQuery = useQuery({
    queryKey: ['validator-scope', accessToken, currentRegionId],
    enabled: Boolean(accessToken && currentUser),
    queryFn: async () => {
      const [popList, odpList, regionList] = await Promise.all([
        api.listPops(accessToken!, { region_id: currentRegionId }),
        api.listOdpDevices(accessToken!, { region_id: currentRegionId, limit: 150 }),
        api.listRegions(accessToken!),
      ]);
      const deviceList = await api
        .listDevices(accessToken!, { region_id: currentRegionId, limit: 500 })
        .catch((error) => {
          console.warn('Fallback to ODP list for asset devices:', error);
          return { rows: odpList.rows };
        });

      return {
        pops: popList.rows,
        odpDevices: odpList.rows,
        devices: deviceList.rows,
        regions: regionList.rows,
      };
    },
  });
  const progressRange = useMemo(() => {
    const today = new Date();
    return {
      month: today.getMonth() + 1,
      year: today.getFullYear(),
    };
  }, []);
  const regionalProgressQuery = useQuery({
    queryKey: ['regional-validation-progress', accessToken, progressRange.month, progressRange.year],
    enabled: Boolean(accessToken && currentUser),
    queryFn: async () => api.getValidationProgress(accessToken!, progressRange),
    staleTime: 5 * 60 * 1000,
  });
  const notificationInboxQuery = useQuery({
    queryKey: ['notification-inbox', accessToken, currentUser?.id],
    enabled: Boolean(accessToken && currentUser),
    queryFn: async () => api.listNotifications(accessToken!, 10),
    staleTime: 30 * 1000,
    // iOS stopgap while APNs is unavailable (free provisioning has no
    // aps-environment entitlement): poll the inbox so new items can be
    // mirrored as local banners while the app is in the foreground.
    refetchInterval: isIOS ? 30 * 1000 : false,
  });
  const validationHistoryQuery = useQuery({
    queryKey: ['my-validation-history', accessToken, currentUser?.id],
    enabled: Boolean(accessToken && currentUser),
    queryFn: async () => api.listMyValidationHistory(accessToken!, { page: 1, limit: 50 }),
    staleTime: 60 * 1000,
  });

  const seenInboxIdsRef = useRef<Set<string> | null>(null);
  const seenInboxUserRef = useRef<string | null>(null);

  // iOS stopgap while APNs is unavailable (free provisioning has no
  // aps-environment entitlement and the backend sender is FCM-only):
  // mirror newly arrived inbox items as local banners while the app is
  // in the foreground. Remote push still requires the paid program.
  useEffect(() => {
    if (!isIOS || !currentUser) return;
    const items = notificationInboxQuery.data?.data?.items || [];
    if (seenInboxUserRef.current !== currentUser.id) {
      seenInboxUserRef.current = currentUser.id;
      seenInboxIdsRef.current = null;
    }
    const seen = seenInboxIdsRef.current;
    if (!seen) {
      seenInboxIdsRef.current = new Set(items.map((item) => item.id));
      return;
    }
    const fresh = items.filter((item) => !item.read_at && !seen.has(item.id));
    items.forEach((item) => seen.add(item.id));
    if (seen.size > 100) {
      seenInboxIdsRef.current = new Set([...seen].slice(-50));
    }
    const latest = fresh[fresh.length - 1];
    if (latest) {
      void presentLocalNotification(latest.title || 'Syntrix-One', latest.body || '', {
        notification_id: latest.id,
      });
    }
  }, [currentUser, notificationInboxQuery.data]);

  const regionDisplayName = useMemo(() => {
    const regions = (validatorScopeQuery.data?.regions || []) as RegionItem[];
    return getUserRegionName(currentUser, regions);
  }, [currentUser, validatorScopeQuery.data?.regions]);
  const getRegionLabelById = useCallback((regionId?: string | null) => {
    if (!regionId) return null;
    const regions = (validatorScopeQuery.data?.regions || []) as RegionItem[];
    const matchedRegion = regions.find((region) => region.id === regionId);
    return matchedRegion?.region_name || matchedRegion?.name || matchedRegion?.region_code || null;
  }, [validatorScopeQuery.data?.regions]);
  const lastScopeSyncLabel = useMemo(() => formatLastSync(validatorScopeQuery.dataUpdatedAt), [validatorScopeQuery.dataUpdatedAt]);
  const validatorHistoryPayload = validationHistoryQuery.data?.data || null;
  const validatorHistory = useMemo<ValidatorValidationHistoryItem[]>(
    () => validatorHistoryPayload?.items || [],
    [validatorHistoryPayload?.items]
  );

  useEffect(() => {
    setIsDataLoading(validatorScopeQuery.isFetching);
  }, [validatorScopeQuery.isFetching]);

  useEffect(() => {
    if (!validatorScopeQuery.data) return;
    setDataError('');
    setPops(validatorScopeQuery.data.pops);
    setOdpDevices(validatorScopeQuery.data.odpDevices);
    setDevices(validatorScopeQuery.data.devices);
  }, [validatorScopeQuery.data]);

  useEffect(() => {
    if (!validatorScopeQuery.error) return;
    console.error('Failed to load validator data:', validatorScopeQuery.error);
    if (validatorScopeQuery.error instanceof ApiError && validatorScopeQuery.error.status === 401) {
      void handleSessionExpired();
      return;
    }
    setDataError((validatorScopeQuery.error as Error).message || 'Failed to load validator data.');
  }, [validatorScopeQuery.error]);

  useEffect(() => {
    if (!validationHistoryQuery.error) return;
    console.error('Failed to load validation history:', validationHistoryQuery.error);
    if (validationHistoryQuery.error instanceof ApiError && validationHistoryQuery.error.status === 401) {
      void handleSessionExpired();
    }
  }, [validationHistoryQuery.error]);

  const handleLogout = async () => {
    await unregisterPushNotifications(accessToken);
    if (accessToken) {
      api.logout(accessToken).catch((error) => console.warn('Logout API failed:', error));
    }
    await clearSession();
    setAccessToken(null);
    setCurrentUser(null);
    setPops([]);
    setOdpDevices([]);
    setSelectedPop(null);
    setSelectedDevice(null);
    setRegionMismatchDevice(null);
    setDetailLoading(false);
    showToast('success', translate(locale, 'session.logoutSuccess'), translate(locale, 'session.logoutSuccessDescription'));
  };

  const assetSearchKey = assetSearch.trim().toLowerCase();

  const filteredPops = useMemo(
    () => pops.filter((pop) =>
      getPopName(pop).toLowerCase().includes(assetSearchKey) ||
      getPopLocation(pop).toLowerCase().includes(assetSearchKey)
    ),
    [assetSearchKey, pops]
  );

  const selectedPopDevices = useMemo(
    () => {
      if (!selectedPop) return [];
      const merged = new Map<string, DeviceItem>();
      [...devices, ...odpDevices].forEach((device) => {
        if (device.pop_id === selectedPop.id) merged.set(device.id, device);
      });
      return Array.from(merged.values());
    },
    [devices, odpDevices, selectedPop]
  );
  const scopedDevices = useMemo(() => {
    const merged = new Map<string, DeviceItem>();
    [...devices, ...odpDevices].forEach((device) => {
      merged.set(device.id, device);
    });
    return Array.from(merged.values());
  }, [devices, odpDevices]);
  const validatedDevices = useMemo(() => odpDevices.filter((device) => getValidationStatus(device) === 'valid'), [odpDevices]);
  const scopedValidatedDevices = useMemo(() => scopedDevices.filter((device) => getValidationStatus(device) === 'valid'), [scopedDevices]);
  const scopedActionNeededDevices = useMemo(
    () => scopedDevices.filter((device) => {
      const latestHistory = validatorHistory.find((item) => item.entity_id === device.id);
      if (latestHistory && latestHistory.current_status !== 'rejected_by_adminregion') return false;
      const status = getValidationStatus(device);
      return !status || status === 'unvalidated' || status.includes('reject') || ['draft', 'pending', 'pending_async'].includes(status);
    }),
    [scopedDevices, validatorHistory]
  );
  const filteredSelectedPopDevices = useMemo(() => selectedPopDevices.filter((device) => {
    const status = getValidationStatus(device);
    const deviceType = getDeviceTypeKey(device);
    const matchesSearch = !assetSearchKey || [device.id, device.device_id, device.device_code, device.device_name, device.inventory_id, device.serial_number]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(assetSearchKey));
    const matchesType = !selectedAssetDeviceType || deviceType === selectedAssetDeviceType;
    const matchesStatus =
      deviceStatusFilter === 'all' ||
      (deviceStatusFilter === 'queue' && (!status || status === 'unvalidated' || status.includes('reject') || ['draft', 'pending', 'pending_async'].includes(status))) ||
      (deviceStatusFilter === 'unvalidated' && (!status || status === 'unvalidated')) ||
      (deviceStatusFilter === 'pending' && ['draft', 'pending', 'pending_async'].includes(status)) ||
      (deviceStatusFilter === 'valid' && status === 'valid') ||
      (deviceStatusFilter === 'rejected' && (status.includes('reject') || status === 'invalid'));
    return matchesSearch && matchesType && matchesStatus;
  }), [assetSearchKey, deviceStatusFilter, selectedAssetDeviceType, selectedPopDevices]);
  const priorityQueueCount = useMemo(
    () => odpDevices.filter((device) => isValidationQueueStatus(getValidationStatus(device))).length,
    [odpDevices]
  );
  const odpCountByPopId = useMemo(() => {
    const counts = new Map<string, number>();
    odpDevices.forEach((device) => {
      if (device.pop_id) {
        counts.set(device.pop_id, (counts.get(device.pop_id) || 0) + 1);
      }
    });
    return counts;
  }, [odpDevices]);
  const deviceCountByPopId = useMemo(() => {
    const grouped = new Map<string, Set<string>>();
    [...devices, ...odpDevices].forEach((device) => {
      if (device.pop_id) {
        if (!grouped.has(device.pop_id)) grouped.set(device.pop_id, new Set());
        grouped.get(device.pop_id)?.add(device.id);
      }
    });
    const counts = new Map<string, number>();
    grouped.forEach((ids, popId) => counts.set(popId, ids.size));
    return counts;
  }, [devices, odpDevices]);
  const selectedPopDeviceTypeSummaries = useMemo(() => {
    const grouped = new Map<string, DeviceItem[]>();
    selectedPopDevices.forEach((device) => {
      const key = getDeviceTypeKey(device);
      grouped.set(key, [...(grouped.get(key) || []), device]);
    });

    return Array.from(grouped.entries())
      .map(([type, rows]) => ({
        type,
        count: rows.length,
        lastUpdate: rows
          .map((device) => device.updated_at || device.created_at)
          .filter(Boolean)
          .sort((a, b) => new Date(String(b)).getTime() - new Date(String(a)).getTime())[0] || null,
        readyCount: rows.filter((device) => getValidationStatus(device) === 'valid' || String(device.status || '').toLowerCase() === 'active').length,
      }))
      .filter((summary) => !assetSearchKey || summary.type.toLowerCase().includes(assetSearchKey))
      .sort((a, b) => a.type.localeCompare(b.type));
  }, [assetSearchKey, selectedPopDevices]);

  async function clearSession() {
    await Promise.all([
      Preferences.remove({ key: SESSION_KEYS.accessToken }),
      Preferences.remove({ key: SESSION_KEYS.refreshToken }),
      Preferences.remove({ key: SESSION_KEYS.expiresAt }),
      Preferences.remove({ key: SESSION_KEYS.lastActivityAt }),
    ]);
  }

  async function handleSessionExpired() {
    await unregisterPushNotifications(accessToken);
    await clearSession();
    setAccessToken(null);
    setCurrentUser(null);
    setPops([]);
    setOdpDevices([]);
    setDevices([]);
    setSelectedPop(null);
    setSelectedAssetDeviceType(null);
    setSelectedDevice(null);
    setRegionMismatchDevice(null);
    setDetailLoading(false);
    setCurrentView('main');
    setAuthError(translate(locale, 'session.expired'));
  }

  async function handleAuthenticated(token: string, user: SyntrixUser) {
    setAuthError('');
    await touchSessionActivity();
    setAccessToken(token);
    setCurrentUser(user);
    setActiveTab('home');
    showToast('success', translate(locale, 'toast.loginSuccess'), translate(locale, 'toast.loginSuccessDescription'));
  }

  async function openDeviceDetail(device: DeviceItem) {
    setSelectedDevice(device);
    setScannedResult(null);
    setCurrentView('detail');
    setDetailLoading(Boolean(accessToken));
    if (!accessToken) {
      setDetailLoading(false);
      return;
    }

    try {
      const [response, popResponse] = await Promise.all([
        api.getDevice(accessToken, device.id),
        device.pop_id && !pops.some((item) => item.id === device.pop_id)
          ? api.getPop(accessToken, device.pop_id).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (popResponse?.data) {
        setPops((prev) => (prev.some((item) => item.id === popResponse.data.id) ? prev : [popResponse.data, ...prev]));
        setSelectedPop(popResponse.data);
      }
      setSelectedDevice(response.data);
      setOdpDevices((prev) => prev.some((item) => item.id === response.data.id)
        ? prev.map((item) => (item.id === response.data.id ? response.data : item))
        : [response.data, ...prev]);
      setDevices((prev) => prev.some((item) => item.id === response.data.id)
        ? prev.map((item) => (item.id === response.data.id ? response.data : item))
        : [response.data, ...prev]);
    } catch (error) {
      console.error('Failed to load device detail:', error);
      if (error instanceof ApiError && error.status === 401) {
        await handleSessionExpired();
      }
    } finally {
      setDetailLoading(false);
    }
  }

  function isOutsideValidatorRegion(device: DeviceItem) {
    return Boolean(currentRegionId && device.region_id && device.region_id !== currentRegionId);
  }

  function canValidateDevice(device: DeviceItem) {
    return Boolean(isValidatorAccount && currentRegionId && device.region_id && device.region_id === currentRegionId);
  }

  function openRegionMismatch(device: DeviceItem) {
    setScanLoading(false);
    setDetailLoading(false);
    setSelectedDevice(null);
    setRegionMismatchDevice(device);
    setScannedResult(null);
    setCurrentView('region-mismatch');
  }

  function buildQrContextDevice(context: { id: string; region_id?: string | null; device_type_key?: string | null; device_name?: string | null }): DeviceItem {
    return {
      id: context.id,
      region_id: context.region_id || null,
      device_type_key: context.device_type_key || undefined,
      device_name: context.device_name || undefined,
    };
  }

  async function showQrContextDialog(deviceId: string, fallbackError?: unknown) {
    try {
      const response = await api.getPublicQrDeviceContext(deviceId);
      const context = response.data;
      const deviceRegionName =
        context.region?.region_name ||
        context.region?.region_code ||
        getRegionLabelById(context.region_id) ||
        translate(locale, 'regionMismatch.otherRegion');

      if (context.region_id && currentRegionId && context.region_id !== currentRegionId) {
        setScanLoading(false);
        setRegionMismatchDevice(buildQrContextDevice(context));
        showScanDialog(
          translate(locale, 'regionMismatch.title'),
          translate(locale, 'qr.otherRegionDescription', {
            deviceRegion: deviceRegionName,
            validatorRegion: regionDisplayName,
          }),
        );
        return;
      }

      setScanLoading(false);
      showScanDialog(translate(locale, 'qr.mismatch'), translate(locale, 'qr.notAccessibleDescription'));
    } catch {
      const status = fallbackError instanceof ApiError ? fallbackError.status : 0;
      setScanLoading(false);
      showScanDialog(
        translate(locale, 'qr.mismatch'),
        status === 404 || status === 410
          ? translate(locale, 'qr.notFoundDescription')
          : translate(locale, 'qr.notAccessibleDescription'),
      );
    }
  }

  const openNotificationTarget = useCallback(async (entityId?: string | null) => {
    const cleanEntityId = String(entityId || '').trim();
    if (!cleanEntityId || !accessToken) return;

    try {
      const response = await api.getDevice(accessToken, cleanEntityId);
      if (isOutsideValidatorRegion(response.data)) {
        openRegionMismatch(response.data);
        return;
      }
      setSelectedDevice(response.data);
      setScannedResult(null);
      setCurrentView('detail');
    } catch (error) {
      console.warn('Failed to open notification target:', error);
      showToast('error', 'Notifikasi tidak dapat dibuka', 'Target device belum tersedia atau akses tidak valid.');
    }
  }, [accessToken, currentRegionId, showToast]);

  async function openValidationFromQr(device: DeviceItem) {
    if (!isValidatorAccount) {
      setScannedResult(null);
      await openDeviceDetail(device);
      return;
    }

    if (!currentRegionId) {
      setSelectedDevice(null);
      setScannedResult(null);
      setCurrentView('main');
      showScanDialog(translate(locale, 'qr.mismatch'), translate(locale, 'qr.mismatchDescription'));
      return;
    }

    if (!accessToken) return;

    try {
      const [response, popResponse] = await Promise.all([
        api.getDevice(accessToken, device.id),
        device.pop_id && !pops.some((item) => item.id === device.pop_id)
          ? api.getPop(accessToken, device.pop_id).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (popResponse?.data) {
        setPops((prev) => (prev.some((item) => item.id === popResponse.data.id) ? prev : [popResponse.data, ...prev]));
        setSelectedPop(popResponse.data);
      }
      if (!canValidateDevice(response.data)) {
        openRegionMismatch(response.data);
        return;
      }
      setSelectedDevice(response.data);
      setScannedResult(getDeviceName(response.data));
      setCurrentView('validation');
      setOdpDevices((prev) => prev.some((item) => item.id === response.data.id)
        ? prev.map((item) => (item.id === response.data.id ? response.data : item))
        : [response.data, ...prev]);
      setDevices((prev) => prev.some((item) => item.id === response.data.id)
        ? prev.map((item) => (item.id === response.data.id ? response.data : item))
        : [response.data, ...prev]);
    } catch (error) {
      console.error('Failed to load scanned device context:', error);
      if (error instanceof ApiError && error.status === 401) {
        await handleSessionExpired();
        return;
      }
      showScanDialog(translate(locale, 'qr.mismatch'), translate(locale, 'qr.mismatchDescription'));
    }
  }

  async function handleQrResult(result: string) {
    if (scanLookupInFlightRef.current) return;
    const lookupValues = extractDeviceLookupValues(result);
    const normalizedValues = lookupValues.map((value) => value.toLowerCase());
    const scanStartedAt = Date.now();
    const matchesLookup = (device: DeviceItem) =>
      [device.id, device.device_id, device.device_code, device.device_name, device.inventory_id, device.serial_number]
        .filter(Boolean)
        .some((value) => normalizedValues.includes(String(value).toLowerCase()))
    scanLookupInFlightRef.current = true;
    setIsScannerOpen(false);
    setScanLoading(true);
    // Keep the loading dialog perceptible for fast local lookups: without
    // a minimum display time, true->false lands in the same tick for
    // already-synced devices and the dialog never paints.
    const finishScanLoading = async () => {
      const elapsed = Date.now() - scanStartedAt;
      if (elapsed < 1400) {
        await new Promise((resolve) => setTimeout(resolve, 1400 - elapsed));
      }
      setScanLoading(false);
    };

    try {
      if (accessToken) {
        const idCandidate = lookupValues.find((value) => /^[0-9a-f-]{32,36}$/i.test(value));
        if (idCandidate) {
          try {
            const response = await api.getDevice(accessToken, idCandidate);
            setOdpDevices((prev) => (prev.some((item) => item.id === response.data.id) ? prev.map((item) => (item.id === response.data.id ? response.data : item)) : [response.data, ...prev]));
            await openValidationFromQr(response.data);
            await finishScanLoading();
            return;
          } catch (error) {
            console.warn('QR device lookup failed:', error);
            await showQrContextDialog(idCandidate, error);
            return;
          }
        }
      }

      const matchedDevice = scopedDevices.find(matchesLookup);

      if (matchedDevice) {
        await openValidationFromQr(matchedDevice);
        await finishScanLoading();
        return;
      }

      if (isOfflineMode) {
        const offlineStub = {
          id: lookupValues.find((val) => /^[0-9a-f-]{32,36}$/i.test(val)) || `offline-${Date.now()}`,
          device_name: result,
          device_code: result,
          device_id: result,
          region_id: currentRegionId,
          validation_status: 'unvalidated',
          status: 'active',
        };
        await openValidationFromQr(offlineStub);
        await finishScanLoading();
        return;
      }

      if (accessToken) {
        const searchCandidates = lookupValues
          .map((value) => value.trim())
          .filter((value) => value.length > 2 && value.length < 160 && !/^https?:\/\//i.test(value))
          .slice(0, 5);

        // Sequential loops: each API call gets the full 15s timeout, so 5
        // candidates x 2 searches could keep the loading dialog up for ~150s.
        // Search all candidates in parallel and take the first match in
        // candidate order instead.
        const searchOnce = async (candidate: string, scoped: boolean) => {
          try {
            const response = await api.listDevices(accessToken, {
              ...(scoped ? { region_id: currentRegionId } : {}),
              search: candidate,
              limit: 5,
            });
            return response.rows.find(matchesLookup) || null;
          } catch (error) {
            console.warn(scoped ? 'QR device search failed:' : 'QR global device search failed:', error);
            return null;
          }
        };

        for (const scoped of [true, false]) {
          const results = await Promise.all(searchCandidates.map((candidate) => searchOnce(candidate, scoped)));
          const foundDevice = results.find(Boolean) as DeviceItem | undefined;
          if (foundDevice) {
            if (scoped) {
              setOdpDevices((prev) => (prev.some((item) => item.id === foundDevice.id) ? prev.map((item) => (item.id === foundDevice.id ? foundDevice : item)) : [foundDevice, ...prev]));
            }
            setDevices((prev) => (prev.some((item) => item.id === foundDevice.id) ? prev.map((item) => (item.id === foundDevice.id ? foundDevice : item)) : [foundDevice, ...prev]));
            await openValidationFromQr(foundDevice);
            await finishScanLoading();
            return;
          }
        }
      }

      setScannedResult(null);
      showScanDialog(translate(locale, 'qr.mismatch'), translate(locale, 'qr.notFoundDescription'));
    } catch (error) {
      console.warn('Failed to process scanned QR:', error);
      setScannedResult(null);
      showScanDialog(translate(locale, 'qr.mismatch'), translate(locale, 'qr.mismatchDescription'));
    } finally {
      setScanLoading(false);
      scanLookupInFlightRef.current = false;
    }
  }

  useEffect(() => {
    if (!pendingQrDeepLink || !accessToken || !currentUser) return;
    const qrResult = pendingQrDeepLink;
    setPendingQrDeepLink('');
    void handleQrResult(qrResult);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQrDeepLink, accessToken, currentUser]);

  async function handleValidationSubmitted(device: DeviceItem) {
    setScannedResult(null);
    void validationHistoryQuery.refetch();
    setCurrentView('detail');
    await openDeviceDetail(device);
  }

  useEffect(() => {
    if (!accessToken || !currentUser) return undefined;

    let cleanup: (() => Promise<void>) | undefined;
    let disposed = false;

    setupPushNotifications(accessToken, {
      onForeground: (notification) => {
        showToast('info', notification.title || 'Syntrix-One', notification.body || 'Notification received.');
        void validatorScopeQuery.refetch();
        void validationHistoryQuery.refetch();
        void notificationInboxQuery.refetch();
      },
      onAction: async (action) => {
        const data = action.notification?.data || {};
        const entityId = String(data.entity_id || '').trim();
        await openNotificationTarget(entityId);
      },
      onRegistrationError: (error) => {
        console.warn('Push notification setup failed:', error);
      },
    }).then((remove) => {
      if (disposed) {
        void remove();
        return;
      }
      cleanup = remove;
    });

    return () => {
      disposed = true;
      if (cleanup) void cleanup();
    };
  }, [accessToken, currentUser, openNotificationTarget, showToast]);

  const handleNavigationBack = useCallback(async () => {
    if (isScannerOpen) {
      setIsScannerOpen(false);
      return;
    }

    if (isProfileOpen) {
      setIsProfileOpen(false);
      return;
    }

    if (isNotificationOpen) {
      setIsNotificationOpen(false);
      return;
    }

    if (currentView === 'validation') {
      setValidationBackConfirmOpen(true);
      return;
    }

    if (currentView === 'detail') {
      setDetailLoading(false);
      setCurrentView('main');
      setScannedResult(null);
      return;
    }

    if (currentView === 'region-mismatch') {
      setRegionMismatchDevice(null);
      setCurrentView('main');
      setActiveTab('home');
      return;
    }

    if (activeTab === 'assets' && selectedAssetDeviceType) {
      setSelectedAssetDeviceType(null);
      setDeviceStatusFilter('all');
      setAssetSearch('');
      return;
    }

    if (activeTab === 'assets' && selectedPop) {
      setSelectedPop(null);
      setDeviceStatusFilter('all');
      setAssetSearch('');
      return;
    }

    if (activeTab !== 'home') {
      setActiveTab('home');
      return;
    }

    const now = Date.now();
    if (now - lastBackPressRef.current < 2000) {
      await CapacitorApp.exitApp();
      return;
    }

    lastBackPressRef.current = now;
    showToast('info', translate(locale, 'toast.exitApp'), translate(locale, 'toast.exitAppDescription'));
  }, [activeTab, currentView, isNotificationOpen, isProfileOpen, isScannerOpen, locale, selectedAssetDeviceType, selectedDevice, selectedPop, showToast]);

  useEffect(() => {
    let isDisposed = false;
    let removeBackListener: (() => void) | undefined;

    CapacitorApp.addListener('backButton', () => {
      void handleNavigationBack();
    }).then((listener) => {
      if (isDisposed) {
        listener.remove();
        return;
      }
      removeBackListener = () => listener.remove();
    });

    return () => {
      isDisposed = true;
      removeBackListener?.();
    };
  }, [handleNavigationBack]);

  // Touch gestures (accelerators only — the visible back buttons and the
  // Android hardware back remain the accessible alternatives):
  // - edge swipe (either screen edge) performs the same back action as
  //   handleNavigationBack, including closing the scanner first;
  // - pull down from the top of the current scroller refreshes all queries.
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let tracking = false;
    let pulling = false;
    let scrollerAtTop = false;
    let edge: 'left' | 'right' | null = null;

    const findScroller = (target: EventTarget | null): HTMLElement | null => {
      let element = target instanceof HTMLElement ? target : null;
      while (element && element !== document.body) {
        const overflowY = window.getComputedStyle(element).overflowY;
        if (
          element.scrollHeight > element.clientHeight &&
          (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
        ) {
          return element;
        }
        element = element.parentElement;
      }
      return document.scrollingElement instanceof HTMLElement ? document.scrollingElement : null;
    };

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest('input, textarea, select')) return;
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = Date.now();
      tracking = true;
      pulling = false;
      const width = window.innerWidth;
      edge = startX <= 28 ? 'left' : startX >= width - 28 ? 'right' : null;
      const scroller = findScroller(target);
      scrollerAtTop = !scroller || scroller.scrollTop <= 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!tracking || !scrollerAtTop) return;
      // Pull-to-refresh is disabled while the scanner is open.
      if (document.body.classList.contains('barcode-scanner-active')) return;
      const touch = event.touches[0];
      if (!touch) return;
      const dy = touch.clientY - startY;
      const dx = touch.clientX - startX;
      if (!pulling && dy > 12 && Math.abs(dy) > Math.abs(dx)) {
        pulling = true;
      }
      if (pulling) {
        setPullDistance(Math.min(Math.max(dy, 0), 130));
        if (dy > 24) event.preventDefault();
      }
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const touch = event.changedTouches[0];
      const wasPulling = pulling;
      pulling = false;
      setPullDistance(0);
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      const isEdgeSwipe =
        Math.abs(dx) > 90 &&
        Math.abs(dx) > Math.abs(dy) * 1.5 &&
        Date.now() - startTime < 700 &&
        ((edge === 'left' && dx > 0) || (edge === 'right' && dx < 0));
      if (isEdgeSwipe) {
        void handleNavigationBack();
        return;
      }
      if (wasPulling && dy > 84) {
        setIsPullRefreshing(true);
        void queryClient.invalidateQueries().finally(() => setIsPullRefreshing(false));
      }
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [handleNavigationBack, queryClient]);

  useEffect(() => {
    scrollToScreenTop();
  }, [activeTab, currentView, regionMismatchDevice?.id, selectedAssetDeviceType, selectedDevice?.id, selectedPop?.id]);

  useEffect(() => {
    setIsProfileOpen(false);
    setIsNotificationOpen(false);
  }, [activeTab, currentView]);

  useEffect(() => {
    if (currentView !== 'validation') {
      setValidationBackConfirmOpen(false);
    }
  }, [currentView]);

  const inboxItems = notificationInboxQuery.data?.data?.items || [];
  const notificationUnreadCount = notificationInboxQuery.data?.data?.unread_count || 0;
  const notifications: AppNotification[] = inboxItems.map((item) => ({
    id: item.id,
    title: item.title,
    desc: item.body,
    time: formatNotificationTime(item.created_at),
    type: toNotificationTone(item),
    isRead: Boolean(item.read_at),
  }));

  async function handleMarkAllNotificationsRead() {
    if (!accessToken || !notifications.length) return;
    await api.markAllNotificationsRead(accessToken).catch((error) => {
      console.warn('Failed to mark all notifications read:', error);
    });
    await notificationInboxQuery.refetch();
  }

  async function handleOpenNotification(notification: AppNotification) {
    const item = inboxItems.find((entry) => entry.id === notification.id);
    if (!item || !accessToken) return;
    if (!item.read_at) {
      await api.markNotificationRead(accessToken, item.id).catch((error) => {
        console.warn('Failed to mark notification read:', error);
      });
      void notificationInboxQuery.refetch();
    }
    setIsNotificationOpen(false);
    await openNotificationTarget(item.entity_id || (item.data?.entity_id as string | undefined));
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className={`min-h-[100dvh] w-full bg-background text-foreground font-sans selection:bg-primary/20 overflow-x-clip relative ${isDarkTheme ? 'app-theme-dark' : 'app-theme-light'}`}>


      <LocaleProvider locale={locale}>
      <Suspense fallback={<AppLoader variant="screen" label={translate(locale, 'activity.loadingComponents')} description={translate(locale, 'activity.preparingComponents')} />}>
      <AnimatePresence mode="wait">
        {isBootstrapping ? (
          <AppLoader variant="screen" label={translate(locale, 'activity.loadingSession')} description={translate(locale, 'activity.preparingAccess')} />
        ) : !isOnboardingComplete ? (
          <OnboardingView onComplete={() => setIsOnboardingComplete(true)} />
        ) : !accessToken || !currentUser ? (
          <LoginPage authError={authError} onLogin={handleAuthenticated} />
        ) : (
          <div className="app-shell mx-auto relative z-10 flex min-h-[100dvh] flex-col">
            
            <AnimatePresence mode="wait">
              {currentView === 'validation' ? (
                <ValidationForm 
                  deviceName={scannedResult || (selectedDevice ? getDeviceName(selectedDevice) : "Unknown Device")} 
                  accessToken={accessToken}
                  device={selectedDevice}
                  pop={selectedDevice ? pops.find((pop) => pop.id === selectedDevice.pop_id) || null : selectedPop}
                  onClose={() => {
                    setValidationBackConfirmOpen(false);
                    setCurrentView(selectedDevice ? 'detail' : 'main');
                    setScannedResult(null);
                  }} 
                  onSubmitted={(device) => {
                    void handleValidationSubmitted(device);
                  }}
                />
              ) : currentView === 'region-mismatch' && regionMismatchDevice ? (
                <RegionMismatchScreen
                  device={regionMismatchDevice}
                  validatorRegionName={regionDisplayName}
                  deviceRegionName={getRegionLabelById(regionMismatchDevice.region_id)}
                  onBack={() => {
                    setRegionMismatchDevice(null);
                    setCurrentView('main');
                    setActiveTab('home');
                  }}
                />
              ) : currentView === 'detail' && selectedDevice ? (
                detailLoading ? (
                  <AppLoader
                    variant="screen"
                    label={translate(locale, 'asset.loading')}
                    description={translate(locale, 'asset.loadingDescription')}
                  />
                ) : (
                  <OdpDetailView
                    accessToken={accessToken}
                    device={selectedDevice}
                    pop={pops.find((pop) => pop.id === selectedDevice.pop_id) || null}
                    regionName={regionDisplayName}
                    onBack={() => {
                      setDetailLoading(false);
                      setCurrentView('main');
                      setScannedResult(null);
                    }}
                  />
                )
              ) : (
            <>
              {isOfflineMode || offlineQueueCount > 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="px-3 pt-2 text-center"
                >
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 shadow-sm dark:text-amber-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span>
                      {isOfflineMode ? 'Modus Offline Lapangan' : 'Antrean Validasi Offline'}
                      {offlineQueueCount > 0 ? ` (${offlineQueueCount} Tersimpan)` : ''}
                    </span>
                  </div>
                </motion.div>
              ) : null}

              <a href="#main-content" className="sr-only z-[300] rounded-[var(--app-radius-control)] bg-card px-4 py-2.5 text-sm font-semibold text-primary shadow-lg focus:not-sr-only focus:absolute focus:start-3 focus:top-[calc(var(--safe-area-top)+0.75rem)]">{translate(locale, 'app.skipToContent')}</a>

              <AppTopBar
                accessToken={accessToken}
                currentUser={currentUser}
                regionDisplayName={regionDisplayName}
                isProfileOpen={isProfileOpen}
                isNotificationOpen={isNotificationOpen}
                notifications={notifications}
                notificationUnreadCount={notificationUnreadCount}
                isNotificationLoading={notificationInboxQuery.isFetching}
                onCloseNotification={() => setIsNotificationOpen(false)}
                onCloseProfile={() => setIsProfileOpen(false)}
                onMarkAllNotificationsRead={() => {
                  void handleMarkAllNotificationsRead();
                }}
                onOpenNotification={(notification) => {
                  void handleOpenNotification(notification);
                }}
                onLogout={handleLogout}
                onOpenTab={setActiveTab}
                onToggleNotification={() => {
                  setIsNotificationOpen((value) => !value);
                  setIsProfileOpen(false);
                }}
                onToggleProfile={() => setIsProfileOpen((value) => !value)}
              />

        {/* 3. Main Dashboard (Technical Overview) */}
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <DashboardHomeView
              dataError={dataError}
              devices={odpDevices}
              isDataLoading={isDataLoading}
              lastScopeSyncLabel={lastScopeSyncLabel}
              progressData={regionalProgressQuery.data?.data}
              progressLoading={regionalProgressQuery.isFetching}
              showSyncTimezone={Boolean(validatorScopeQuery.dataUpdatedAt)}
              totalActionNeeded={scopedActionNeededDevices.length}
              totalDevices={scopedDevices.length}
              totalPops={pops.length}
              totalValidated={scopedValidatedDevices.length}
              validatorHistory={validatorHistory}
              validatorSubmittedTotal={validatorHistoryPayload?.summary.submitted_total || 0}
              validatorLastSubmittedAt={validatorHistoryPayload?.summary.last_submitted_at || null}
              onOpenAssets={() => setActiveTab('assets')}
              onOpenDevice={(device) => void openDeviceDetail(device)}
              onOpenValidationHistory={() => setActiveTab('history')}
            />
          )}

          {activeTab === 'assets' && (
            <AssetBrowserView
              assetSearch={assetSearch}
              deviceStatusFilter={deviceStatusFilter}
              filteredPops={filteredPops}
              filteredSelectedPopDevices={filteredSelectedPopDevices}
              selectedAssetDeviceType={selectedAssetDeviceType}
              selectedPop={selectedPop}
              selectedPopDevices={selectedPopDevices}
              selectedPopDeviceTypeSummaries={selectedPopDeviceTypeSummaries}
              popsCount={pops.length}
              deviceCountByPopId={deviceCountByPopId}
              odpCountByPopId={odpCountByPopId}
              isLoading={isDataLoading}
              onBackToPops={() => {
                setSelectedPop(null);
                setAssetSearch('');
                setDeviceStatusFilter('all');
                setSelectedAssetDeviceType(null);
              }}
              onBackToPopDetail={() => {
                setAssetSearch('');
                setDeviceStatusFilter('all');
                setSelectedAssetDeviceType(null);
              }}
              onOpenDevice={(device) => {
                void openDeviceDetail(device);
              }}
              onSelectDeviceType={(type) => {
                setAssetSearch('');
                setDeviceStatusFilter('all');
                setSelectedAssetDeviceType(type);
              }}
              onSelectPop={(pop) => {
                setSelectedPop(pop);
                setAssetSearch('');
                setDeviceStatusFilter('all');
                setSelectedAssetDeviceType(null);
              }}
              onSearchChange={setAssetSearch}
              onStatusFilterChange={setDeviceStatusFilter}
            />
          )}

          {activeTab === 'profile' && (
            <motion.main
              key="profile"
              id="main-content"
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={slidePageIn}
              exit={{ opacity: 0 }}
              transition={pageTransition}
              className="app-page-x app-secondary-page flex-1"
            >
              <ProfileView
                accessToken={accessToken}
                currentUser={currentUser}
                regionDisplayName={regionDisplayName}
                onProfileUpdated={setCurrentUser}
                onLogout={handleLogout}
                onBack={() => setActiveTab('home')}
                validatedCount={validatedDevices.length}
              />
            </motion.main>
          )}

          {activeTab === 'history' && (
            <ValidationHistoryView
              history={validatorHistoryPayload}
              isLoading={validationHistoryQuery.isFetching}
              onBack={() => setActiveTab('home')}
              onOpenDevice={(device) => {
                void openDeviceDetail(device);
              }}
            />
          )}

          {activeTab === 'settings' && (
            <motion.main
              key="settings"
              id="main-content"
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={slidePageIn}
              exit={{ opacity: 0 }}
              transition={pageTransition}
              className="app-page-x app-secondary-page flex-1"
            >
              <SettingsView
                locale={locale}
                themeMode={themeMode}
                onLocaleChange={(nextLocale) => {
                  void updateLocale(nextLocale);
                }}
                onBack={() => setActiveTab('home')}
                onThemeModeChange={(nextMode) => {
                  void updateThemeMode(nextMode);
                }}
              />
            </motion.main>
          )}

          {activeTab === 'about' && (
            <motion.main
              key="about"
              id="main-content"
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={slidePageIn}
              exit={{ opacity: 0 }}
              transition={pageTransition}
              className="app-page-x app-secondary-page flex-1"
            >
              <AboutView onClose={() => setActiveTab('home')} />
            </motion.main>
          )}
        </AnimatePresence>

        {['home', 'assets'].includes(activeTab) ? (
          <AppBottomNav
            activeTab={activeTab}
            onOpenAssets={() => setActiveTab('assets')}
            onOpenHome={() => setActiveTab('home')}
            onScan={() => setIsScannerOpen(true)}
          />
        ) : null}
      </>
    )}
  </AnimatePresence>
</div>
        )}
      </AnimatePresence>

      {/* QR Scanner Overlay */}
      <AnimatePresence>
        {isScannerOpen && (
          <QRScanner 
            onClose={() => setIsScannerOpen(false)} 
            onScan={(result) => {
              void handleQrResult(result);
            }} 
          />
        )}
      </AnimatePresence>

      <AppToast
        open={Boolean(scannedResult && currentView === 'main')}
        tone="success"
        title={translate(locale, 'qr.result')}
        description={scannedResult ? formatScanResultPreview(scannedResult) : undefined}
        onClose={() => setScannedResult(null)}
      />
      {validationBackConfirmOpen ? (
        <div className="fixed inset-0 z-[190] flex items-center justify-center bg-slate-950/40 px-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="validation-back-confirm-title">
          <div ref={backConfirmRef} className="w-full max-w-sm rounded-[var(--app-radius-sheet)] border border-border/60 bg-card p-5 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[var(--app-radius-card)] border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 id="validation-back-confirm-title" className="text-lg font-semibold tracking-tight text-foreground">Keluar dari form validasi?</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Progress form tersimpan sebagai draft lokal di perangkat ini, tetapi validasi belum dikirim sebelum kamu menekan Submit.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setValidationBackConfirmOpen(false)}
                className="rounded-[var(--app-radius-control)] bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground shadow-xs transition-[background-color,transform] active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
              >
                Lanjutkan Validasi
              </button>
              <button
                type="button"
                onClick={() => {
                  setValidationBackConfirmOpen(false);
                  setCurrentView(selectedDevice ? 'detail' : 'main');
                  setScannedResult(null);
                }}
                className="rounded-[var(--app-radius-control)] border border-border/60 bg-card px-4 py-3.5 text-sm font-medium text-muted-foreground shadow-xs transition-[background-color,transform] hover:bg-muted/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
              >
                Keluar Form
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <AnimatePresence>
        {scanLoading ? (
          <motion.div
            key="scan-loading-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[170] flex items-center justify-center bg-slate-950/60 px-6 backdrop-blur-sm"
            aria-live="polite"
            aria-busy="true"
          >
            <motion.div
              initial={{ y: 18, scale: 0.97, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 18, scale: 0.97, opacity: 0 }}
              transition={{ type: 'spring', damping: 24, stiffness: 260 }}
              className="w-full max-w-sm"
            >
              <div className="flex flex-col items-center gap-3 rounded-[var(--app-radius-sheet)] border border-border/60 bg-card p-6 text-center shadow-2xl">
                <Loader2 className="h-9 w-9 animate-spin text-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-foreground">{translate(locale, 'qr.loadingData')}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{translate(locale, 'qr.loadingDataDescription')}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <ActivityDialog
        open={scanDialog.open}
        tone="warning"
        title={scanDialog.title}
        description={scanDialog.description}
        confirmLabel={translate(locale, 'validation.understand')}
        onClose={closeScanDialog}
      />
      <AppToast
        open={toast.open}
        tone={toast.tone}
        title={toast.title}
        description={toast.description}
        onClose={closeToast}
      />
      {(pullDistance > 0 || isPullRefreshing) ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 z-[160] flex flex-col items-center gap-1"
          style={{
            top: 'max(0.75rem, env(safe-area-inset-top))',
            opacity: isPullRefreshing ? 1 : Math.min(1, pullDistance / 84),
          }}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-slate-900/90 text-white shadow-xl backdrop-blur-md">
            <RefreshCw
              className={`h-5 w-5 ${isPullRefreshing ? 'animate-spin' : ''}`}
              style={isPullRefreshing ? undefined : { transform: `rotate(${(Math.min(pullDistance, 84) / 84) * 180}deg)` }}
            />
          </div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
            {isPullRefreshing
              ? translate(locale, 'gesture.refreshing')
              : pullDistance > 84
                ? translate(locale, 'gesture.releaseToRefresh')
                : translate(locale, 'gesture.pullToRefresh')}
          </p>
        </div>
      ) : null}
      <span className="sr-only" role="status">
        {isPullRefreshing ? translate(locale, 'gesture.refreshing') : ''}
      </span>
      </Suspense>
      </LocaleProvider>
    </div>
    </MotionConfig>
  );
};

export default FiberValidationApp;
