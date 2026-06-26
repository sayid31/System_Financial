import { cn } from '../../lib/utils';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'violet';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
  success: 'bg-emerald-900/30 text-emerald-400 border border-emerald-900/50',
  warning: 'bg-amber-900/30 text-amber-400 border border-amber-900/50',
  danger:  'bg-red-900/30 text-red-400 border border-red-900/50',
  violet:  'bg-violet-900/30 text-violet-400 border border-violet-900/50',
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
