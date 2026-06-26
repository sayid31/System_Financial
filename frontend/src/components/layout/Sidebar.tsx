import {
  BarChart3,
  Clock,
  LayoutDashboard,
  Settings,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface NavItem {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  badge?: string;
  disabled?: boolean;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: <LayoutDashboard size={16} />, active: true },
  { label: 'Projections', icon: <TrendingUp size={16} /> },
  { label: 'History', icon: <Clock size={16} /> },
  { label: 'Analytics', icon: <BarChart3 size={16} />, badge: 'Soon', disabled: true },
  { label: 'AI Risk Analysis', icon: <Sparkles size={16} />, badge: 'Soon', disabled: true },
];

export function Sidebar() {
  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col border-r border-zinc-800/60 bg-zinc-950">
      {/* ── Logo / Brand ── */}
      <div className="flex h-14 items-center gap-2.5 border-b border-zinc-800/60 px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 shadow-lg shadow-violet-900/50">
          <TrendingUp size={14} className="text-white" />
        </div>
        <div className="leading-none">
          <p className="text-sm font-semibold text-zinc-100 tracking-tight">FinSight</p>
          <p className="text-[10px] text-zinc-500 tracking-wide">Financial Forecaster</p>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto px-2 py-4">
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
          Workspace
        </p>
        <ul className="flex flex-col gap-0.5">
          {navItems.map((item) => (
            <li key={item.label}>
              <button
                disabled={item.disabled}
                className={cn(
                  'group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm',
                  'transition-colors duration-150',
                  'disabled:pointer-events-none disabled:opacity-40',
                  item.active
                    ? 'bg-zinc-800 text-zinc-100 font-medium'
                    : 'text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      item.active ? 'text-violet-400' : 'text-zinc-600 group-hover:text-zinc-400'
                    )}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-full bg-zinc-800 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-500 border border-zinc-700">
                    {item.badge}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* ── Footer / Settings ── */}
      <div className="border-t border-zinc-800/60 px-2 py-3">
        <button className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-300">
          <Settings size={15} />
          Settings
        </button>
        {/* User avatar placeholder */}
        <div className="mt-2 flex items-center gap-2.5 rounded-lg px-2.5 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-[11px] font-bold text-white">
            MS
          </div>
          <div className="min-w-0 leading-none">
            <p className="truncate text-xs font-medium text-zinc-300">M. Sayid</p>
            <p className="truncate text-[10px] text-zinc-600">Pro Plan</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
