import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, ChevronRight, Info, LogOut, Settings, User } from 'lucide-react';
import { api, type SyntrixUser } from '../services/api';
import { useLocale } from '../lib/locale';
import { getUserAvatarAttachmentId, getUserInitials, getUserName, triggerHapticFeedback } from '../lib/validator-app';
import { type AppNotification, NotificationPanel } from './notification-panel';
import { AppIconTile, useEscapeKey } from './ui/app-ui';

type AppTopBarProps = {
  accessToken: string;
  currentUser: SyntrixUser;
  regionDisplayName: string;
  isProfileOpen: boolean;
  isNotificationOpen: boolean;
  notifications: AppNotification[];
  notificationUnreadCount?: number;
  isNotificationLoading?: boolean;
  onCloseNotification: () => void;
  onMarkAllNotificationsRead?: () => void;
  onOpenNotification?: (notification: AppNotification) => void;
  onCloseProfile: () => void;
  onLogout: () => void;
  onOpenTab: (tab: string) => void;
  onToggleNotification: () => void;
  onToggleProfile: () => void;
};

export function AppTopBar({
  accessToken,
  currentUser,
  regionDisplayName,
  isProfileOpen,
  isNotificationOpen,
  notifications,
  notificationUnreadCount = 0,
  isNotificationLoading = false,
  onCloseNotification,
  onMarkAllNotificationsRead,
  onOpenNotification,
  onCloseProfile,
  onLogout,
  onOpenTab,
  onToggleNotification,
  onToggleProfile,
}: AppTopBarProps) {
  const { t } = useLocale();
  useEscapeKey(onCloseProfile, isProfileOpen);
  useEscapeKey(onCloseNotification, isNotificationOpen);
  const [avatarUrl, setAvatarUrl] = useState('');
  const avatarAttachmentId = getUserAvatarAttachmentId(currentUser);
  const menuItems = [
    { icon: User, label: t('nav.profile'), tab: 'profile' },
    { icon: Settings, label: t('nav.settings'), tab: 'settings' },
    { icon: Info, label: t('nav.about'), tab: 'about' },
    { icon: LogOut, label: t('nav.logout'), onClick: onLogout, critical: true },
  ];

  useEffect(() => {
    let isCancelled = false;
    let objectUrl = '';

    async function loadAvatar() {
      setAvatarUrl('');
      if (!avatarAttachmentId) return;

      try {
        const blob = await api.previewAttachment(accessToken, avatarAttachmentId);
        objectUrl = URL.createObjectURL(blob);
        if (!isCancelled) {
          setAvatarUrl(objectUrl);
        }
      } catch {
        if (!isCancelled) {
          setAvatarUrl('');
        }
      }
    }

    void loadAvatar();

    return () => {
      isCancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accessToken, avatarAttachmentId]);

  return (
    <header className="sticky top-0 z-40 bg-background px-3 pb-2 pt-[calc(var(--safe-area-top)+0.25rem)] min-[390px]:px-4">
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="gpu-layer flex items-center justify-between gap-3 rounded-[var(--app-radius-card)] border border-border/60 bg-card px-3 py-2.5 transition-colors hover:border-primary/40"
      >
          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback(10);
              onToggleProfile();
            }}
            aria-expanded={isProfileOpen}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-[var(--app-radius-control)] text-start focus-visible:ring-2 focus-visible:ring-ring"
          >
            {/* Avatar with Primary Glow Ring */}
            <div className="group relative shrink-0 text-start">
              <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-[var(--app-radius-control)] border border-primary/50 bg-primary shadow-lg shadow-primary/30">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-mono text-xs font-bold text-primary-foreground tracking-wider">{getUserInitials(currentUser)}</span>
                )}
              </div>
              <div className="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse" aria-hidden="true" />
            </div>

            {/* Identity & Region */}
            <div className="min-w-0 text-start">
              <h1 className="truncate text-sm font-bold tracking-tight text-foreground leading-tight">{getUserName(currentUser)}</h1>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="max-w-[10rem] truncate rounded-md border border-border bg-accent px-1.5 py-0.5 font-mono text-xs font-semibold text-accent-foreground">
                  {regionDisplayName}
                </span>
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              </div>
            </div>
          </button>

          {/* Notification Button with Glow Badge */}
          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback(10);
              onToggleNotification();
            }}
            className="relative shrink-0 transition-transform focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
            aria-label={t('nav.notifications')}
            aria-expanded={isNotificationOpen}
          >
            <AppIconTile size="sm" tone="slate" className="transition-colors hover:border-primary/40">
              <Bell className="h-4 w-4 text-foreground" aria-hidden="true" />
            </AppIconTile>
            {notificationUnreadCount > 0 && (
              <div className="absolute -end-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full border-2 border-background bg-primary px-1 font-mono text-xs font-bold text-primary-foreground">
                {notificationUnreadCount > 9 ? '9+' : notificationUnreadCount}
              </div>
            )}
          </button>
        </motion.div>

      {/* Profile Slide-down Dropdown */}
      <AnimatePresence>
        {isProfileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseProfile}
              className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ type: 'spring', damping: 24, stiffness: 350 }}
              className="absolute inset-x-4 top-[calc(100%+4px)] z-50 overflow-hidden rounded-[var(--app-radius-card)] border border-border/60 bg-card p-2 shadow-xl"
            >
              <div className="flex flex-col gap-1">
                {menuItems.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (item.onClick) {
                        item.onClick();
                      } else if (item.tab) {
                        onOpenTab(item.tab);
                      }
                      onCloseProfile();
                    }}
                    className={`flex w-full items-center justify-between rounded-[var(--app-radius-control)] px-3.5 py-2.5 text-xs font-semibold transition-colors active:scale-[0.96] ${
                      item.critical
                        ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                        : 'text-foreground hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 opacity-40" />
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <NotificationPanel
        isOpen={isNotificationOpen}
        notifications={notifications}
        isLoading={isNotificationLoading}
        onClose={onCloseNotification}
        onMarkAllRead={onMarkAllNotificationsRead}
        onOpenNotification={onOpenNotification}
      />
    </header>
  );
}
