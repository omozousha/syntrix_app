import { useEffect, useState } from 'react';
import { Device } from '@capacitor/device';
import { FileText, Network, ShieldCheck } from 'lucide-react';
import { useLocale } from '../lib/locale';
import { triggerHapticFeedback } from '../lib/validator-app';
import { ActivityDialog, type ActivityDialogTone } from './ui/activity-dialog';
import { AppCard, AppIconTile, SecondaryScreenHeader } from './ui/app-ui';

type AboutViewProps = {
  onClose: () => void;
};

const APP_VERSION_LABEL = '2.4.0-build.77';

export function AboutView({ onClose }: AboutViewProps) {
  const { t } = useLocale();
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [dialog, setDialog] = useState<{ open: boolean; tone: ActivityDialogTone; title: string; description?: string }>({
    open: false,
    tone: 'info',
    title: '',
  });

  useEffect(() => {
    const fetchDeviceInfo = async () => {
      const info = await Device.getInfo();
      setDeviceInfo(info);
    };
    fetchDeviceInfo();
  }, []);

  return (
    <div className="space-y-5 pb-8">
      <SecondaryScreenHeader
        eyebrow={t('about.info')}
        title={t('about.title')}
        description={t('about.subtitle')}
        onBack={onClose}
      />

      <div className="flex flex-col items-center gap-3 py-4">
        <div className="flex size-18 items-center justify-center rounded-[var(--app-radius-card)] border border-primary/30 bg-primary shadow-xl shadow-primary/25">
          <Network className="size-9 text-primary-foreground drop-shadow-xs" />
        </div>
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Syntrix-One</h1>
          <p className="text-xs font-bold text-primary ">Validation Matrix v{APP_VERSION_LABEL}</p>
        </div>
      </div>

      <AppCard className="space-y-4">
        <p className="text-xs font-semibold text-muted-foreground text-center leading-relaxed">
          {t('about.appDescription')}
        </p>

        <div className="space-y-2.5 pt-2 border-t border-border/40">
          {[
            { label: t('about.appVersion'), value: APP_VERSION_LABEL },
            { label: t('about.platform'), value: deviceInfo?.platform?.toUpperCase() || 'WEB' },
            { label: t('about.model'), value: deviceInfo?.model || 'Generic Browser' },
            { label: t('about.osVersion'), value: deviceInfo?.osVersion || 'N/A' },
            { label: t('about.access'), value: 'Validator Only' },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 border-b border-border/30 pb-2 last:border-0">
              <span className="font-mono text-xs font-bold text-muted-foreground ">{row.label}</span>
              <span className="min-w-0 truncate text-end font-mono text-xs font-semibold text-foreground">{row.value}</span>
            </div>
          ))}
        </div>
      </AppCard>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            triggerHapticFeedback(10);
            setDialog({
              open: true,
              tone: 'info',
              title: 'Privacy Policy',
              description: 'Aplikasi Syntrix-One mengumpulkan foto bukti validasi fisik ODP, lokasi koordinat GPS WGS84, dan identitas validator semata-mata untuk keperluan verifikasi aset jaringan optik perusahaan.',
            });
          }}
          className="flex items-center justify-center gap-1.5 rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 py-3 text-xs font-medium text-foreground transition-[background-color,border-color] hover:bg-muted/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          <span>Privacy Policy</span>
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHapticFeedback(10);
            setDialog({
              open: true,
              tone: 'info',
              title: 'Terms of Use',
              description: 'Seluruh data validasi, foto fisik, dan topologi jaringan yang terhubung melalui Syntrix-One adalah properti rahasia perusahaan. Validator wajib menjaga keamanan akun.',
            });
          }}
          className="flex items-center justify-center gap-1.5 rounded-[var(--app-radius-control)] border border-border/60 bg-muted/20 py-3 text-xs font-medium text-foreground transition-[background-color,border-color] hover:bg-muted/40 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
        >
          <FileText className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-400" />
          <span>Terms of Use</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          triggerHapticFeedback(10);
          onClose();
        }}
        className="w-full rounded-[var(--app-radius-control)] border border-primary/30 bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-[background-color,transform] active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t('about.close')}
      </button>

      <div className="pb-2 pt-1 text-center">
        <p className="text-xs font-bold text-muted-foreground/60 ">
          &copy; 2026 SYN TRIX INFRASTRUCTURE SYSTEMS
        </p>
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
