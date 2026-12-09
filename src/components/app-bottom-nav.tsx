import { motion } from 'motion/react';
import { Briefcase, LayoutDashboard, Scan } from 'lucide-react';
import { useLocale } from '../lib/locale';
import { triggerHapticFeedback } from '../lib/validator-app';
import { NavItem } from './nav-item';

type AppBottomNavProps = {
  activeTab: string;
  onOpenAssets: () => void;
  onOpenHome: () => void;
  onScan: () => void;
};

export function AppBottomNav({ activeTab, onOpenAssets, onOpenHome, onScan }: AppBottomNavProps) {
  const { t } = useLocale();

  return (
    <nav className="app-fixed-bottom fixed left-1/2 z-50 w-[min(calc(100%-1.5rem),28rem)] -translate-x-1/2">
      {/* Outer Floating Dock */}
      <motion.div
        initial={{ y: 80 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="app-surface gpu-layer relative flex h-16 items-center justify-between overflow-visible rounded-2xl border border-border/60 px-6 shadow-xl backdrop-blur-2xl"
      >
        {/* Left Tab: Dashboard */}
        <NavItem
          icon={LayoutDashboard}
          label={t('app.dashboard')}
          active={activeTab === 'home'}
          onClick={() => {
            triggerHapticFeedback(10);
            onOpenHome();
          }}
        />

        {/* Center Floating Elevated Scan Button (Syntrix Crimson Red 360°) */}
        <div className="absolute -top-6 left-1/2 -translate-x-1/2">
          <motion.button
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', damping: 20, stiffness: 400 }}
            onClick={() => {
              triggerHapticFeedback([15, 30, 15]);
              onScan();
            }}
            className="gpu-layer relative flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border-2 border-background bg-gradient-to-tr from-rose-600 via-rose-500 to-red-500 p-1 shadow-lg shadow-rose-600/30 focus-visible:ring-2 focus-visible:ring-ring/50 active:shadow-none"
            aria-label="Pindai QR"
          >
            <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-tr from-rose-600 to-red-600">
              <Scan className="h-7 w-7 text-white drop-shadow-xs" aria-hidden="true" />
            </div>

            {/* Ambient Laser Glow Ring */}
            <div className="absolute -inset-1.5 -z-10 rounded-full bg-rose-500/25 blur-md" aria-hidden="true" />
          </motion.button>
        </div>

        {/* Right Tab: Asset */}
        <NavItem
          icon={Briefcase}
          label={t('app.asset')}
          active={activeTab === 'assets'}
          onClick={() => {
            triggerHapticFeedback(10);
            onOpenAssets();
          }}
        />
      </motion.div>
    </nav>
  );
}
