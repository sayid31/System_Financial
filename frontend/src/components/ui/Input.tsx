import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  prefix?: string;   // e.g. "$" for currency fields
  suffix?: string;   // e.g. "units"
}

export function Input({
  label,
  error,
  hint,
  prefix,
  suffix,
  className,
  id,
  ...props
}: InputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-medium text-zinc-400 tracking-wide uppercase">
        {label}
      </label>

      <div className="relative flex items-center">
        {/* Currency/unit prefix */}
        {prefix && (
          <span className="absolute left-3 text-sm font-medium text-zinc-500 select-none pointer-events-none">
            {prefix}
          </span>
        )}

        <input
          {...props}
          id={inputId}
          className={cn(
            'w-full rounded-lg border bg-zinc-900 text-zinc-100 text-sm',
            'placeholder:text-zinc-600',
            'transition-colors duration-150',
            'focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500',
            // Error state styling
            error
              ? 'border-red-500/60 focus:ring-red-500/30 focus:border-red-500'
              : 'border-zinc-800 hover:border-zinc-700',
            // Padding adjustments for prefix/suffix
            prefix ? 'pl-7' : 'pl-3',
            suffix ? 'pr-16' : 'pr-3',
            'h-10',
            className
          )}
        />

        {/* Unit suffix */}
        {suffix && (
          <span className="absolute right-3 text-xs text-zinc-500 select-none pointer-events-none">
            {suffix}
          </span>
        )}
      </div>

      {/* Error message — aria-live so screen readers announce it */}
      {error && (
        <p className="text-xs text-red-400" role="alert" aria-live="polite">
          {error}
        </p>
      )}
      {/* Hint text (shown when there's no error) */}
      {!error && hint && (
        <p className="text-xs text-zinc-600">{hint}</p>
      )}
    </div>
  );
}
