import { type ReactNode, useEffect, useState } from 'react';
import { Camera } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { PushNotifications } from '@capacitor/push-notifications';
import { Bell, Camera as CameraIcon, CheckCircle2, ChevronRight, Database, MapPin, Network, QrCode, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '../lib/locale';
import { ensureDndBypassNotificationChannel, getNotificationPolicyStatus, openNotificationPolicySettings } from '../lib/notification-policy';
import { APP_STATE_KEYS } from '../lib/validator-app';
import { AppAlert, AppButton, AppCard, AppChip, AppIconTile } from './ui/app-ui';

type OnboardingViewProps = {
  onComplete: () => void;
};

const onboardingSteps = [
  {
    icon: QrCode,
    titleKey: 'onboarding.qr',
    descriptionKey: 'onboarding.qrDescription',
  },
  {
    icon: CameraIcon,
    titleKey: 'onboarding.evidence',
    descriptionKey: 'onboarding.evidenceDescription',
  },
  {
    icon: Database,
    titleKey: 'onboarding.draft',
    descriptionKey: 'onboarding.draftDescription',
  },
] as const;

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const { t } = useLocale();
  const [isRequesting, setIsRequesting] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState('');
  const [isCameraPermissionActive, setIsCameraPermissionActive] = useState(false);
  const [isLocationPermissionActive, setIsLocationPermissionActive] = useState(false);
  const [isNotificationPermissionActive, setIsNotificationPermissionActive] = useState(false);
  const [isPriorityAlertActive, setIsPriorityAlertActive] = useState(false);
  const hasCorePermissions = isCameraPermissionActive && isLocationPermissionActive && isNotificationPermissionActive && isPriorityAlertActive;

  useEffect(() => {
    let isMounted = true;

    async function checkPermissions() {
      try {
        const camera = await Camera.checkPermissions();
        const location = await Geolocation.checkPermissions();
        const notification = await PushNotifications.checkPermissions();
        const policy = await getNotificationPolicyStatus('syntrix_high_priority');
        const isCameraActive = camera.camera === 'granted';
        const isLocationActive = location.location === 'granted';
        const isNotificationActive = notification.receive === 'granted';
        const isPriorityActive = policy.hasPolicyAccess && policy.channelBypassDnd;
        if (!isMounted) return;

        setIsCameraPermissionActive(isCameraActive);
        setIsLocationPermissionActive(isLocationActive);
        setIsNotificationPermissionActive(isNotificationActive);
        setIsPriorityAlertActive(isPriorityActive);
        if (isCameraActive && isLocationActive && isNotificationActive && isPriorityActive) {
          setPermissionStatus(t('onboarding.permissionActive'));
        }
      } catch {
        if (isMounted) {
          setIsCameraPermissionActive(false);
          setIsLocationPermissionActive(false);
          setIsNotificationPermissionActive(false);
          setIsPriorityAlertActive(false);
        }
      }
    }

    void checkPermissions();

    return () => {
      isMounted = false;
    };
  }, [t]);

  async function requestPermissions() {
    setIsRequesting(true);
    setPermissionStatus('');
    try {
      const camera = await Camera.requestPermissions({ permissions: ['camera'] });
      const location = await Geolocation.requestPermissions({ permissions: ['location'] });
      const notification = await PushNotifications.requestPermissions();
      await LocalNotifications.requestPermissions().catch(() => null);
      const policy = await ensureDndBypassNotificationChannel('syntrix_high_priority');
      const isCameraActive = camera.camera === 'granted';
      const isLocationActive = location.location === 'granted';
      const isNotificationActive = notification.receive === 'granted';
      const isPriorityActive = policy.hasPolicyAccess && policy.channelBypassDnd;
      setIsCameraPermissionActive(isCameraActive);
      setIsLocationPermissionActive(isLocationActive);
      setIsNotificationPermissionActive(isNotificationActive);
      setIsPriorityAlertActive(isPriorityActive);

      if (isCameraActive && isLocationActive && isNotificationActive && !isPriorityActive) {
        setPermissionStatus(t('onboarding.dndAccessRequired'));
        await openNotificationPolicySettings().catch(() => null);
        return;
      }

      setPermissionStatus(
        isCameraActive && isLocationActive && isNotificationActive && isPriorityActive
          ? t('onboarding.permissionActive')
          : t('onboarding.permissionIncomplete'),
      );
    } catch (error) {
      setPermissionStatus((error as Error).message || t('onboarding.permissionProcessFailed'));
    } finally {
      setIsRequesting(false);
    }
  }

  async function finishOnboarding() {
    await Preferences.set({ key: APP_STATE_KEYS.onboardingComplete, value: 'true' });
    onComplete();
  }

  return (
    <motion.main
      id="main-content"
      tabIndex={-1}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-shell mx-auto flex min-h-[100dvh] flex-col px-4 sm:px-6 py-[calc(var(--safe-area-top)+1rem)]"
    >
      <div className="flex flex-1 flex-col justify-center gap-4">
        {/* Header Hero */}
        <div className="flex items-center gap-4 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-4 shadow-liquid">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-[var(--app-radius-control)] bg-primary shadow-md shadow-primary/25">
            <Network className="size-7 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <AppChip active tone={hasCorePermissions ? 'emerald' : 'rose'}>
              {hasCorePermissions ? t('onboarding.ready') : t('onboarding.setup')}
            </AppChip>
            <h1 className="mt-1.5 text-lg font-bold tracking-tight text-foreground">{t('onboarding.fieldValidator')}</h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t('onboarding.subtitle')}
            </p>
          </div>
        </div>

        {/* SOP Steps Card */}
        <AppCard className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-3 px-1 border-b border-border/40 pb-2">
            <div>
              <p className="app-label">{t('onboarding.sop')}</p>
              <h2 className="app-title text-sm">{t('onboarding.qr')}</h2>
            </div>
            <AppIconTile tone="primary" size="sm">
              <ShieldCheck className="h-4 w-4 text-primary" />
            </AppIconTile>
          </div>
          <div className="space-y-2">
            {onboardingSteps.map((item, index) => (
              <motion.div
                key={item.titleKey}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 * index, duration: 0.16 }}
                className="flex gap-3 rounded-[var(--app-radius-control)] border border-border/50 bg-muted/20 p-2.5 items-center"
              >
                <AppIconTile tone={index === 0 ? 'primary' : index === 1 ? 'emerald' : 'amber'} size="sm">
                  <item.icon className="h-4 w-4" />
                </AppIconTile>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground">{t(item.titleKey)}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed truncate">{t(item.descriptionKey)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </AppCard>

        {/* Permissions Grid */}
        <AppCard className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            <PermissionTile
              icon={<CameraIcon className="h-4 w-4" />}
              label={t('onboarding.camera')}
              description={t('onboarding.cameraDescription')}
              active={isCameraPermissionActive}
            />
            <PermissionTile
              icon={<MapPin className="h-4 w-4" />}
              label={t('onboarding.location')}
              description={t('onboarding.locationDescription')}
              active={isLocationPermissionActive}
            />
            <PermissionTile
              icon={<Bell className="h-4 w-4" />}
              label={t('onboarding.notification')}
              description={t('onboarding.notificationDescription')}
              active={isNotificationPermissionActive}
            />
            <PermissionTile
              icon={<ShieldCheck className="h-4 w-4" />}
              label={t('onboarding.priorityAlert')}
              description={t('onboarding.priorityAlertDescription')}
              active={isPriorityAlertActive}
            />
          </div>
        </AppCard>

        {permissionStatus ? <AppAlert tone={hasCorePermissions ? 'success' : 'info'}>{permissionStatus}</AppAlert> : null}

        <div className="grid grid-cols-1 gap-2 pt-1">
          {!hasCorePermissions ? (
            <AppButton
              type="button"
              disabled={isRequesting}
              onClick={requestPermissions}
              fullWidth
              className="py-3.5 font-bold"
            >
              <CameraIcon className="h-4 w-4" />
              <span>{isRequesting ? t('onboarding.process') : t('onboarding.requestPermission')}</span>
            </AppButton>
          ) : null}
          <AppButton
            type="button"
            onClick={finishOnboarding}
            tone={hasCorePermissions ? 'primary' : 'ghost'}
            fullWidth
            className="py-3.5 font-bold"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>{t('onboarding.continue')}</span>
            <ChevronRight className="h-4 w-4" />
          </AppButton>
        </div>
      </div>
    </motion.main>
  );
}

function PermissionTile({
  icon,
  label,
  description,
  active,
}: {
  icon: ReactNode;
  label: string;
  description: string;
  active: boolean;
}) {
  const { t } = useLocale();
  return (
    <div className="rounded-[var(--app-radius-control)] border border-border/50 bg-muted/20 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-1.5">
        <AppIconTile tone={active ? 'emerald' : 'slate'} size="sm">
          {icon}
        </AppIconTile>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${active ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30' : 'bg-muted text-muted-foreground border border-border/60'}`}>
          {active ? t('onboarding.permissionActiveStatus') : t('onboarding.permissionPendingStatus')}
        </span>
      </div>
      <div>
        <p className="text-xs font-bold text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground line-clamp-1">{description}</p>
      </div>
    </div>
  );
}
