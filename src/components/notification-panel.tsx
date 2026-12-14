import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck } from 'lucide-react';

export type AppNotification = {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: 'critical' | 'warning' | 'optimal';
  isRead?: boolean;
};

type NotificationPanelProps = {
  isOpen: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkAllRead?: () => void;
  onOpenNotification?: (notification: AppNotification) => void;
  isLoading?: boolean;
};

export function NotificationPanel({
  isOpen,
  notifications,
  onClose,
  onMarkAllRead,
  onOpenNotification,
  isLoading = false,
}: NotificationPanelProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="absolute inset-x-3 top-[calc(100%+4px)] z-50 overflow-hidden rounded-[var(--app-radius-card)] border border-border/60 bg-card shadow-2xl"
          >
            {/* Header */}
            <div className="p-4 border-b border-border/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="size-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-foreground">Notifikasi Sistem</h3>
              </div>
              <button
                type="button"
                onClick={onMarkAllRead}
                disabled={!notifications.length}
                className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <CheckCheck className="size-3.5" aria-hidden="true" />
                <span>Tandai Dibaca</span>
              </button>
            </div>

            {/* List */}
            <div className="max-h-[min(360px,50vh)] supports-[height:100dvh]:max-h-[min(360px,50dvh)] overflow-y-auto overscroll-contain p-2 space-y-1">
              {isLoading && (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  Memuat notifikasi...
                </div>
              )}
              {!isLoading && !notifications.length && (
                <div className="p-6 text-center space-y-1">
                  <p className="text-xs font-bold text-foreground">Tidak Ada Notifikasi Baru</p>
                  <p className="text-xs text-muted-foreground">Pemberitahuan validasi & reminder akan tampil di sini.</p>
                </div>
              )}
              {!isLoading &&
                notifications.map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => onOpenNotification?.(notif)}
                    className="w-full flex items-start gap-3 rounded-[var(--app-radius-control)] p-3 text-start transition-colors hover:bg-muted/30 active:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div
                      className={`size-8 rounded-lg shrink-0 flex items-center justify-center border mt-0.5 ${
                        notif.type === 'critical'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                          : notif.type === 'warning'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      <span
                        className={`size-2 rounded-full ${
                          notif.type === 'critical'
                            ? 'bg-rose-500'
                            : notif.type === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4 className="text-xs font-bold text-foreground tracking-tight truncate flex items-center gap-1.5">
                          {!notif.isRead && <span className="size-1.5 rounded-full bg-primary shrink-0" />}
                          <span className="truncate">{notif.title}</span>
                        </h4>
                        <span className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground">{notif.time}</span>
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{notif.desc}</p>
                    </div>
                  </button>
                ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
