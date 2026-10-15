import { memo } from 'react';
import type { LucideIcon } from 'lucide-react';

type NavItemProps = {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
};

function NavItemComponent({ icon: Icon, label, active, onClick }: NavItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-w-18 flex-col items-center gap-0.5 transition-all duration-200 active:scale-95 cursor-pointer ${
        active ? 'text-rose-500 font-bold' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      <div className={`flex items-center justify-center rounded-full px-3.5 py-1.5 transition-all duration-300 ${
        active
          ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30 shadow-[0_0_12px_rgba(225,29,72,0.25)]'
          : 'bg-transparent border border-transparent'
      }`}>
        <Icon className="h-4.5 w-4.5" />
      </div>
      <span className="font-mono text-[8px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}

export const NavItem = memo(NavItemComponent);
