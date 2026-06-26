// =============================================================================
// src/components/ResultsPanel.tsx — Bento Grid Results Display
// =============================================================================
// ARCHITECTURE DECISION: Bento Grid via CSS Grid.
//
// The "Bento Grid" pattern (popularized by Apple's product pages) is a CSS Grid
// layout where items span different numbers of rows and columns, creating an
// asymmetric, magazine-like feel.
//
// We implement it with Tailwind's `col-span-*` and `row-span-*` utilities on
// a 6-column base grid. On smaller screens it collapses to 2 columns.
//
// Each card is a self-contained component with:
//   - A label (what the metric is)
//   - A large numeric value (the result)
//   - A subtle description (why it matters)
//   - Optional trend/status badge
// =============================================================================

import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart2,
  DollarSign,
  Package,
  Percent,
  Sparkles,
  Target,
} from 'lucide-react';
import { cn, formatCurrency, formatPercent, formatUnits, getValueColor } from '../lib/utils';
import type { ProjectionResult } from '../types/index';
import { Badge } from './ui/Badge';

// ---------------------------------------------------------------------------
// Empty / Placeholder State
// ---------------------------------------------------------------------------
function EmptyState() {
  return (
    <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800">
        <BarChart2 size={20} className="text-zinc-600" />
      </div>
      <div>
        <p className="text-sm font-medium text-zinc-400">No projection yet</p>
        <p className="mt-1 text-xs text-zinc-600 max-w-[200px]">
          Fill in the form and click "Calculate Break-Even" to see your financial analysis here.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {['BEP Units', 'Revenue', 'ROI', 'Profit'].map((label) => (
          <span
            key={label}
            className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-[10px] text-zinc-600"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Loading Skeleton
// ---------------------------------------------------------------------------
function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-zinc-800 bg-zinc-900/50 p-4',
        'animate-pulse-subtle',
        className
      )}
    >
      <div className="h-3 w-20 rounded bg-zinc-800" />
      <div className="mt-4 h-8 w-32 rounded bg-zinc-800" />
      <div className="mt-2 h-2.5 w-24 rounded bg-zinc-800/60" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Individual Metric Card
// ---------------------------------------------------------------------------
interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  description: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  valueClassName?: string;
  className?: string;
  delay?: number; // stagger animation
}

function MetricCard({
  label,
  value,
  description,
  icon,
  badge,
  valueClassName,
  className,
  delay = 0,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70 p-4',
        'transition-all duration-200 hover:border-zinc-700 hover:bg-zinc-900',
        'animate-fade-up',
        className
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Subtle gradient shimmer on hover */}
      <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300
                      bg-gradient-to-br from-violet-900/5 via-transparent to-transparent rounded-xl" />

      {/* Card Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-800 text-zinc-500">
            {icon}
          </div>
          <span className="text-[11px] font-medium uppercase tracking-widest text-zinc-500">
            {label}
          </span>
        </div>
        {badge}
      </div>

      {/* Value */}
      <p className={cn('font-numeric text-2xl font-semibold tracking-tight', valueClassName)}>
        {value}
      </p>

      {/* Description */}
      <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-600">{description}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Results Panel
// ---------------------------------------------------------------------------
interface ResultsPanelProps {
  result: ProjectionResult | null;
  isLoading: boolean;
}

export function ResultsPanel({ result, isLoading }: ResultsPanelProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <SkeletonCard className="col-span-2 lg:col-span-3" />
        <SkeletonCard className="col-span-2 lg:col-span-3" />
        <SkeletonCard className="col-span-1 lg:col-span-2" />
        <SkeletonCard className="col-span-1 lg:col-span-4" />
        <SkeletonCard className="col-span-2 lg:col-span-6" />
      </div>
    );
  }

  if (!result) return <EmptyState />;

  const { results, inputs, project, createdAt } = result;
  const isROIPositive = results.roi !== null && results.roi > 0;
  const isProfitPositive = results.projectedProfit !== null && results.projectedProfit > 0;
  const hasProjection = inputs.projectedUnits !== null;

  return (
    <div id="results-panel" className="flex flex-col gap-4">

      {/* ── Results Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">{project.name}</h3>
          <p className="text-xs text-zinc-500">
            Calculated {new Date(createdAt).toLocaleString('en-US', {
              month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
            })}
          </p>
        </div>
        <Badge variant="violet">
          <Sparkles size={9} className="mr-1" />
          Live Result
        </Badge>
      </div>

      {/* ── Bento Grid ── */}
      {/*
        Grid breakdown:
          Row 1: [BEP Units — 3 cols] [BEP Revenue — 3 cols]
          Row 2: [ROI — 2 cols]       [Contribution Margin — 4 cols]
          Row 3: [Projected Profit — 6 cols full width]
          Row 4: [CM per unit — 3 cols] [Units to profitability — 3 cols]  (conditional)
      */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">

        {/* ── BEP Units (large, top-left) ── */}
        <MetricCard
          className="col-span-2 lg:col-span-3"
          delay={0}
          label="Break-Even Units"
          icon={<Package size={13} />}
          value={
            <span className="text-zinc-100">
              {new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(results.bepUnits)}
              <span className="ml-1.5 text-sm font-normal text-zinc-500">units</span>
            </span>
          }
          description="Minimum units to sell before the business stops losing money."
          badge={
            <Badge variant="default">BEP</Badge>
          }
        />

        {/* ── BEP Revenue (large, top-right) ── */}
        <MetricCard
          className="col-span-2 lg:col-span-3"
          delay={60}
          label="Break-Even Revenue"
          icon={<DollarSign size={13} />}
          value={
            <span className="text-zinc-100">
              {formatCurrency(results.bepRevenue)}
            </span>
          }
          description="Minimum revenue needed to cover all fixed and variable costs."
          badge={<Badge variant="default">Revenue</Badge>}
        />

        {/* ── ROI (medium, bottom-left) ── */}
        <MetricCard
          className="col-span-1 lg:col-span-2"
          delay={120}
          label="ROI"
          icon={<Percent size={13} />}
          valueClassName={
            results.roi !== null ? getValueColor(results.roi) : 'text-zinc-600'
          }
          value={
            <span className="flex items-center gap-1">
              {results.roi !== null ? (
                <>
                  {isROIPositive
                    ? <ArrowUpRight size={18} className="text-emerald-400" />
                    : <ArrowDownRight size={18} className="text-red-400" />
                  }
                  {formatPercent(results.roi)}
                </>
              ) : (
                <span className="text-zinc-600 text-base font-normal">Add projected units</span>
              )}
            </span>
          }
          description="Return on initial capital investment."
          badge={
            !hasProjection ? undefined :
            <Badge variant={isROIPositive ? 'success' : 'danger'}>
              {isROIPositive ? 'Profit' : 'Loss'}
            </Badge>
          }
        />

        {/* ── Contribution Margin (medium, bottom-right of row 2) ── */}
        <MetricCard
          className="col-span-1 lg:col-span-4"
          delay={160}
          label="Contribution Margin"
          icon={<Target size={13} />}
          value={
            <span className="text-zinc-100">
              {formatCurrency(results.contributionMargin)}
              <span className="ml-1.5 text-sm font-normal text-zinc-500">/ unit</span>
            </span>
          }
          description={`Each unit sold contributes ${formatCurrency(results.contributionMargin)} toward covering fixed costs (Price − Variable Cost).`}
        />

        {/* ── Projected Profit (full width) ── */}
        <MetricCard
          className="col-span-2 lg:col-span-6"
          delay={220}
          label={hasProjection ? 'Projected Profit' : 'Projected Profit'}
          icon={<BarChart2 size={13} />}
          valueClassName={
            results.projectedProfit !== null
              ? getValueColor(results.projectedProfit)
              : 'text-zinc-600 text-base font-normal'
          }
          value={
            results.projectedProfit !== null ? (
              <span className="flex items-center gap-2">
                {isProfitPositive
                  ? <ArrowUpRight size={20} className="text-emerald-400" />
                  : <ArrowDownRight size={20} className="text-red-400" />
                }
                {formatCurrency(results.projectedProfit)}
                {results.projectedRevenue !== null && (
                  <span className="text-sm font-normal text-zinc-500">
                    on {formatCurrency(results.projectedRevenue)} revenue
                  </span>
                )}
              </span>
            ) : (
              <span>Enter projected units to see profit forecast</span>
            )
          }
          description={
            hasProjection
              ? `At ${inputs.projectedUnits?.toLocaleString()} units: Revenue (${formatCurrency(results.projectedRevenue)}) − Fixed Costs − Total Variable Costs.`
              : 'Provide projected units in the form to unlock profit and ROI forecasting.'
          }
          badge={
            results.projectedProfit !== null ? (
              <Badge variant={isProfitPositive ? 'success' : 'danger'}>
                {isProfitPositive ? 'Above BEP' : 'Below BEP'}
              </Badge>
            ) : (
              <Badge variant="warning">Unlock</Badge>
            )
          }
        />

        {/* ── Insight Row: units above/below BEP ── */}
        {hasProjection && inputs.projectedUnits !== null && (
          <>
            <div
              className="col-span-2 lg:col-span-3 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-4 animate-fade-up"
              style={{ animationDelay: '280ms' }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600 mb-2">
                Gap to Break-Even
              </p>
              <p className={cn(
                'font-numeric text-xl font-semibold',
                getValueColor(inputs.projectedUnits - results.bepUnits)
              )}>
                {formatUnits(Math.abs(inputs.projectedUnits - results.bepUnits))}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">
                {inputs.projectedUnits >= results.bepUnits
                  ? `You project ${formatUnits(inputs.projectedUnits - results.bepUnits)} above break-even.`
                  : `You need ${formatUnits(results.bepUnits - inputs.projectedUnits)} more to reach break-even.`}
              </p>
            </div>

            <div
              className="col-span-2 lg:col-span-3 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-4 animate-fade-up"
              style={{ animationDelay: '320ms' }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600 mb-2">
                Fixed Cost Recovery
              </p>
              <p className={cn('font-numeric text-xl font-semibold', getValueColor(results.roi))}>
                {inputs.projectedUnits >= results.bepUnits ? (
                  <span className="text-emerald-400">Fully Covered</span>
                ) : (
                  <span className="text-red-400">
                    {formatCurrency(
                      inputs.fixedCosts -
                        inputs.projectedUnits * results.contributionMargin
                    )} remaining
                  </span>
                )}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">
                {inputs.projectedUnits >= results.bepUnits
                  ? `Fixed costs of ${formatCurrency(inputs.fixedCosts)} are fully recovered at this volume.`
                  : `${formatUnits(results.bepUnits - inputs.projectedUnits)} more units needed to cover fixed costs.`}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
