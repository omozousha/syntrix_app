import { ArrowLeft, ChevronLeft, MapPin, ShieldAlert } from 'lucide-react';
import { isIOS } from '../lib/platform';
import { motion } from 'motion/react';
import type { DeviceItem } from '../services/api';
import { useLocale } from '../lib/locale';
import { getDeviceName, getDeviceSerial } from '../lib/validator-app';
import { AppButton, AppCard } from './ui/app-ui';

type RegionMismatchScreenProps = {
  device: DeviceItem;
  deviceRegionName?: string | null;
  validatorRegionName: string;
  onBack: () => void;
};

export function RegionMismatchScreen({ device, deviceRegionName, validatorRegionName, onBack }: RegionMismatchScreenProps) {
  const { t } = useLocale();

  return (
    <motion.main
      key="region-mismatch"
      id="main-content"
      tabIndex={-1}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-page-x app-secondary-page flex min-h-[100dvh] flex-col justify-center"
    >
      <AppCard className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--app-radius-card)] border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 shadow-xs">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <div>
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Region Access Mismatch</p>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-foreground">{t('regionMismatch.title')}</h1>
          <p className="mt-2 text-xs font-semibold leading-relaxed text-muted-foreground">
            {t('regionMismatch.description')}
          </p>
        </div>

        <div className="rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 p-4 text-start ">
          <p className="truncate text-base font-bold text-foreground">{getDeviceName(device)}</p>
          <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{getDeviceSerial(device)}</p>
          <div className="mt-3 grid grid-cols-1 gap-2">
            <div className="rounded-lg border border-border/40 bg-card px-3 py-2">
              <p className="text-xs font-medium text-muted-foreground">{t('regionMismatch.validatorRegion')}</p>
              <p className="mt-0.5 font-mono text-xs font-bold text-foreground">{validatorRegionName}</p>
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">{t('regionMismatch.deviceRegion')}</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                <MapPin className="h-3.5 w-3.5" />
                {deviceRegionName || t('regionMismatch.otherRegion')}
              </p>
            </div>
          </div>
        </div>

        <AppButton type="button" onClick={onBack} fullWidth className="py-3.5">
          {isIOS ? <ChevronLeft className="h-5 w-5" /> : <ArrowLeft className="h-4 w-4" />}
          {t('regionMismatch.back')}
        </AppButton>

        <p className="font-mono text-xs font-bold text-muted-foreground">
          {t('qr.scanRegisteredDevice')}
        </p>
      </AppCard>
    </motion.main>
  );
}
