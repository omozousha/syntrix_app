import { useEffect, useState } from 'react';
import { Network as CapNetwork } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';
import { Bell, Database, Moon, Shield, Smartphone, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { type AppLocale, type LocaleKey, useLocale } from '../lib/locale';
import { ensureDndBypassNotificationChannel, getNotificationPolicyStatus, openNotificationPolicySettings } from '../lib/notification-policy';
import { LocalNotifications } from '@capacitor/local-notifications';
import { presentLocalNotification } from '../lib/push-notification-client';
import { triggerHapticFeedback } from '../lib/validator-app';
import type { ThemeMode } from '../App';
import { ActivityDialog, type ActivityDialogTone } from './ui/activity-dialog';
import { AppCard, AppChip, AppIconTile, SecondaryScreenHeader } from './ui/app-ui';

type SettingsViewProps = {
  locale: AppLocale;
  themeMode: ThemeMode;
  onBack: () => void;
  onLocaleChange: (locale: AppLocale) => void;
  onThemeModeChange: (themeMode: ThemeMode) => void;
};

const themeOptions: Array<{ value: ThemeMode; label: string; description: LocaleKey; icon: typeof Smartphone }> = [
  { value: 'system', label: 'System', description: 'settings.systemDescription', icon: Smartphone },
  { value: 'light', label: 'Light', description: 'settings.lightDescription', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'settings.darkDescription', icon: Moon },
];

export function SettingsView({ locale, themeMode, onBack, onLocaleChange, onThemeModeChange }: SettingsViewProps) {
  const { t } = useLocale();
  const [settings, setSettings] = useState({
    biometrics: true,
    autoSync: true,
  });
  const [networkInfo, setNetworkInfo] = useState<any>({ connected: true, connectionType: 'wifi' });
  const [isPriorityAlertActive, setIsPriorityAlertActive] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; tone: ActivityDialogTone; title: string; description?: string }>({
    open: false,
    tone: 'info',
    title: '',
  });

  useEffect(() => {
    async function loadSavedPreferences() {
      const [{ value: savedBio }, { value: savedSync }] = await Promise.all([
        Preferences.get({ key: 'syntrix_pref_biometrics' }),
        Preferences.get({ key: 'syntrix_pref_autosync' }),
      ]);
      setSettings({
        biometrics: savedBio !== 'false',
        autoSync: savedSync !== 'false',
      });
    }
    void loadSavedPreferences();
  }, []);

  const togglePreference = async (key: 'biometrics' | 'autoSync') => {
    triggerHapticFeedback(10);
    const nextValue = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextValue }));
    await Preferences.set({
      key: key === 'biometrics' ? 'syntrix_pref_biometrics' : 'syntrix_pref_autosync',
      value: String(nextValue),
    });
  };

  useEffect(() => {
    let handler: any;

    const setupNetwork = async () => {
      const status = await CapNetwork.getStatus();
      setNetworkInfo(status);
      handler = await CapNetwork.addListener('networkStatusChange', (nextStatus) => {
        setNetworkInfo(nextStatus);
      });
    };

    setupNetwork();

    return () => {
      if (handler) handler.remove();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadPriorityAlertStatus() {
      const status = await getNotificationPolicyStatus('syntrix_high_priority').catch(() => null);
      if (!isMounted || !status) return;
      setIsPriorityAlertActive(status.hasPolicyAccess && status.channelBypassDnd);
    }

    void loadPriorityAlertStatus();
    window.addEventListener('focus', loadPriorityAlertStatus);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', loadPriorityAlertStatus);
    };
  }, []);

  return (
    <div className="space-y-5 pb-4">
      <SecondaryScreenHeader
        eyebrow={t('settings.preferences')}
        title={t('settings.title')}
        description={t('settings.description')}
        onBack={onBack}
      />

      <div className="space-y-2">
        {[
          { id: 'biometrics' as const, label: t('settings.biometrics'), desc: t('settings.biometricsDescription'), icon: Shield },
          { id: 'autoSync' as const, label: t('settings.autoSync'), desc: t('settings.autoSyncDescription'), icon: Database },
        ].map((item) => (
          <div key={item.id} className="group flex items-center justify-between rounded-[var(--app-radius-control)] border border-border/60 bg-card p-3.5">
            <div className="flex items-center gap-3">
              <AppIconTile size="md" tone="primary">
                <item.icon className="h-4 w-4 text-primary" />
              </AppIconTile>
              <div>
                <h4 className="text-xs font-bold tracking-tight text-foreground">{item.label}</h4>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                checked={settings[item.id]}
                onChange={() => void togglePreference(item.id)}
                aria-label={item.label}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`relative h-6 w-11 rounded-full border border-border/60 transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${settings[item.id] ? 'bg-primary' : 'bg-muted'}`}
              >
                <motion.span
                  animate={{ x: settings[item.id] ? 19 : 0 }}
                  className="absolute left-1 top-1 h-4 w-4 rounded-full border border-border/50 bg-white shadow-xs"
                />
              </span>
            </label>
          </div>
        ))}
      </div>

      <AppCard>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="app-label">{t('settings.priorityAlert')}</p>
            <h4 className="text-sm font-bold tracking-tight text-foreground">{t('settings.dndBypass')}</h4>
            <p className="mt-1 text-xs font-medium leading-relaxed text-muted-foreground">
              {t('settings.dndBypassDescription')}
            </p>
          </div>
          <AppChip active={isPriorityAlertActive} tone={isPriorityAlertActive ? 'emerald' : 'rose'}>
            {isPriorityAlertActive ? t('onboarding.permissionActiveStatus') : t('onboarding.permissionPendingStatus')}
          </AppChip>
        </div>
        <button
          type="button"
          onClick={async () => {
            const status = await ensureDndBypassNotificationChannel('syntrix_high_priority').catch(() => null);
            if (status?.hasPolicyAccess && status.channelBypassDnd) {
              setIsPriorityAlertActive(true);
              setDialog({
                open: true,
                tone: 'success',
                title: t('settings.dndBypassActive'),
                description: t('settings.dndBypassActiveDescription'),
              });
              return;
            }

            setDialog({
              open: true,
              tone: 'info',
              title: t('settings.dndBypassRequired'),
              description: t('settings.dndBypassRequiredDescription'),
            });
            await openNotificationPolicySettings().catch(() => null);
          }}
          className="mt-4 w-full rounded-[var(--app-radius-control)] bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-[background-color,transform] active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t('settings.openDndAccess')}
        </button>
        <button
          type="button"
          onClick={async () => {
            const permission = await LocalNotifications.requestPermissions().catch(() => null);
            if (permission?.receive !== 'granted') {
              setDialog({
                open: true,
                tone: 'warning',
                title: t('settings.testNotification'),
                description: t('settings.testNotificationDenied'),
              });
              return;
            }
            await presentLocalNotification(t('settings.testNotification'), t('settings.testNotificationBody'));
            setDialog({
              open: true,
              tone: 'success',
              title: t('settings.testNotification'),
              description: t('settings.testNotificationBody'),
            });
          }}
          className="mt-3 w-full rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 py-3 text-sm font-semibold text-foreground transition-[background-color,transform] active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t('settings.testNotification')}
        </button>
      </AppCard>

      <AppCard>
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div>
            <p className="app-label">{t('language.title')}</p>
            <h4 className="text-sm font-bold tracking-tight text-foreground">Locale</h4>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-muted-foreground">
              {t('language.description')}
            </p>
          </div>
          <AppChip active tone="primary">
            {locale.toUpperCase()}
          </AppChip>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: 'en' as const, label: t('language.english') },
            { value: 'id' as const, label: t('language.indonesian') },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={locale === option.value}
              onClick={() => onLocaleChange(option.value)}
              className={`rounded-[var(--app-radius-control)] border p-3 text-start transition-colors ${
                locale === option.value
                  ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'border-border/60 bg-muted/20 text-foreground hover:bg-muted/40'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-sm font-bold">{option.value}</span>
                {locale === option.value ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
              </div>
              <p className="text-xs font-medium">{option.label}</p>
            </button>
          ))}
        </div>
      </AppCard>

      <AppCard>
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div>
            <p className="app-label">{t('settings.theme')}</p>
            <h4 className="text-sm font-bold tracking-tight text-foreground">{t('settings.themeMode')}</h4>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-muted-foreground">
              {t('settings.manualOrSystem')}
            </p>
          </div>
          <AppChip active tone={themeMode === 'dark' ? 'slate' : 'primary'}>
            {themeMode}
          </AppChip>
        </div>
        <div className="grid grid-cols-3 gap-2 max-[359px]:grid-cols-1">
          {themeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={themeMode === option.value}
              onClick={() => onThemeModeChange(option.value)}
              className={`rounded-[var(--app-radius-control)] border p-3 text-start transition-colors ${
                themeMode === option.value
                  ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'border-border/60 bg-muted/20 text-foreground hover:bg-muted/40'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <option.icon className="h-4 w-4" />
                {themeMode === option.value ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
              </div>
              <p className="text-xs font-medium">{option.label}</p>
              <p className={`mt-1 text-xs font-medium leading-snug ${themeMode === option.value ? 'text-primary-foreground' : 'text-muted-foreground'}`}>
                {t(option.description)}
              </p>
            </button>
          ))}
        </div>
      </AppCard>

      <div className="relative overflow-hidden rounded-[var(--app-radius-card)] border border-border/60 bg-card p-5 text-foreground shadow-liquid">
        <h4 className="font-bold tracking-tight mb-0.5 text-sm">{t('settings.network')}</h4>
        <p className="text-xs font-bold opacity-80 mb-3 text-muted-foreground">{t('settings.connectionBackend')}</p>
        <div className="mb-3 flex items-center justify-between rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 p-2.5">
          <span className="text-xs font-mono">{networkInfo.connectionType === 'wifi' ? 'LOCAL (WIFI)' : String(networkInfo.connectionType).toUpperCase()}</span>
          <span className="font-mono text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase">{networkInfo.connected ? 'Online' : 'Offline'}</span>
        </div>
        <button
          type="button"
          onClick={async () => {
            const status = await CapNetwork.getStatus();
            setDialog({
              open: true,
              tone: status.connected ? 'success' : 'warning',
              title: status.connected ? t('settings.connectionOnline') : t('settings.connectionOffline'),
              description: t('settings.connectionStatus', { status: status.connected ? 'Online' : 'Offline', type: status.connectionType }),
            });
          }}
          className="w-full rounded-[var(--app-radius-control)] border border-border/60 bg-muted/30 py-2.5 text-sm font-medium text-foreground transition-[background-color,transform] hover:bg-muted/50 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t('settings.checkConnection')}
        </button>
      </div>
      <ActivityDialog
        open={dialog.open}
        tone={dialog.tone}
        title={dialog.title}
        description={dialog.description}
        onClose={() => setDialog((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
