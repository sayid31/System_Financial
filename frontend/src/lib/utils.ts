import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// =============================================================================
// `cn` — Class Name Utility
// =============================================================================
// The `cn` function is the most common pattern in modern Tailwind + React projects.
// It combines two libraries:
//   - clsx: conditionally joins class strings (`clsx('a', condition && 'b')`)
//   - tailwind-merge: intelligently merges Tailwind classes, resolving conflicts
//     e.g., `twMerge('p-4 p-6')` → `'p-6'` (last one wins, no duplicate classes)
//
// Without twMerge, passing overriding classes to a component doesn't work:
//   <Button className="bg-red-500" />  ← wouldn't override bg-zinc-900 in Button
// With twMerge, the last `bg-*` class always wins.
// =============================================================================
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// =============================================================================
// Financial Formatting Utilities
// =============================================================================

/**
 * Formats a number as USD currency.
 * Uses the browser's Intl API — locale-aware, no library needed.
 * e.g., 12345.678 → "$12,345.68"
 */
export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Formats a number as a percentage with sign.
 * e.g., 23.456 → "+23.46%", -5.1 → "-5.10%"
 */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

/**
 * Formats a unit count with commas.
 * e.g., 1234.56 → "1,234.56 units"
 */
export function formatUnits(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)} units`;
}

/**
 * Returns Tailwind color classes based on whether a value is positive or negative.
 * Used for ROI, Profit, etc.
 */
export function getValueColor(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'text-zinc-400';
  if (value > 0) return 'text-emerald-400';
  if (value < 0) return 'text-red-400';
  return 'text-zinc-300';
}
