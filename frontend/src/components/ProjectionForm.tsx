import { AlertCircle, Calculator, RotateCcw } from 'lucide-react';
import type { FormEvent } from 'react';
import type { FormErrors, FormValues } from '../types/index';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

interface ProjectionFormProps {
  values: FormValues;
  errors: FormErrors;
  touched: Partial<Record<keyof FormValues, boolean>>;
  isLoading: boolean;
  apiError: string | null;
  onChange: (field: keyof FormValues, value: string) => void;
  onBlur: (field: keyof FormValues) => void;
  onSubmit: (e: FormEvent) => void;
  onReset: () => void;
  hasResult: boolean;
}

// Helper: only show an error when the user has actually interacted with the field
function getFieldError(
  field: keyof FormValues,
  errors: FormErrors,
  touched: Partial<Record<keyof FormValues, boolean>>
): string | undefined {
  return touched[field] ? errors[field] : undefined;
}

export function ProjectionForm({
  values,
  errors,
  touched,
  isLoading,
  apiError,
  onChange,
  onBlur,
  onSubmit,
  onReset,
  hasResult,
}: ProjectionFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">New Projection</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Enter your business financials to calculate the break-even point.
          </p>
        </div>
        {hasResult && (
          <Button variant="ghost" size="sm" type="button" onClick={onReset}
            leftIcon={<RotateCcw size={13} />}>
            Reset
          </Button>
        )}
      </div>

      {/* ── Section: Project Details ── */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col gap-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
          Project Details
        </p>
        <Input
          label="Project Name"
          placeholder="e.g. Coffee Shop Q3 2025"
          value={values.projectName}
          onChange={(e) => onChange('projectName', e.target.value)}
          onBlur={() => onBlur('projectName')}
          error={getFieldError('projectName', errors, touched)}
          autoFocus
        />
        <div>
          <label className="text-xs font-medium text-zinc-400 tracking-wide uppercase mb-1.5 block">
            Description
            <span className="ml-1.5 normal-case text-zinc-600 font-normal">(optional)</span>
          </label>
          <textarea
            value={values.description}
            onChange={(e) => onChange('description', e.target.value)}
            placeholder="Conservative scenario, Q3 2025..."
            rows={2}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100
                       placeholder:text-zinc-600 resize-none transition-colors
                       hover:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500"
          />
        </div>
      </div>

      {/* ── Section: Capital & Costs ── */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col gap-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
          Capital &amp; Costs
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Initial Capital"
            type="number"
            min="0"
            step="any"
            placeholder="50000"
            prefix="$"
            value={values.initialCapital}
            onChange={(e) => onChange('initialCapital', e.target.value)}
            onBlur={() => onBlur('initialCapital')}
            error={getFieldError('initialCapital', errors, touched)}
            hint="Your total startup investment"
          />
          <Input
            label="Fixed Costs"
            type="number"
            min="0"
            step="any"
            placeholder="8000"
            prefix="$"
            value={values.fixedCosts}
            onChange={(e) => onChange('fixedCosts', e.target.value)}
            onBlur={() => onBlur('fixedCosts')}
            error={getFieldError('fixedCosts', errors, touched)}
            hint="Rent, salaries, subscriptions"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Variable Cost / Unit"
            type="number"
            min="0"
            step="any"
            placeholder="3.50"
            prefix="$"
            value={values.variableCostPerUnit}
            onChange={(e) => onChange('variableCostPerUnit', e.target.value)}
            onBlur={() => onBlur('variableCostPerUnit')}
            error={getFieldError('variableCostPerUnit', errors, touched)}
            hint="Cost to produce one unit"
          />
          <Input
            label="Price / Unit"
            type="number"
            min="0"
            step="any"
            placeholder="7.00"
            prefix="$"
            value={values.pricePerUnit}
            onChange={(e) => onChange('pricePerUnit', e.target.value)}
            onBlur={() => onBlur('pricePerUnit')}
            error={getFieldError('pricePerUnit', errors, touched)}
            hint="Revenue per unit sold"
          />
        </div>
      </div>

      {/* ── Section: Projection (Optional) ── */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
            Forecast Volume
          </p>
          <span className="text-[10px] text-zinc-600 font-medium border border-zinc-800 rounded-full px-2 py-0.5">
            Optional
          </span>
        </div>
        <Input
          label="Projected Units"
          type="number"
          min="0"
          step="any"
          placeholder="500"
          suffix="units"
          value={values.projectedUnits}
          onChange={(e) => onChange('projectedUnits', e.target.value)}
          onBlur={() => onBlur('projectedUnits')}
          error={getFieldError('projectedUnits', errors, touched)}
          hint="Expected units sold in this period — enables ROI & profit forecast"
        />
      </div>

      {/* ── API Error Banner ── */}
      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-900/50 bg-red-950/30 px-4 py-3"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
          <div>
            <p className="text-xs font-semibold text-red-400">Calculation failed</p>
            <p className="mt-0.5 text-xs text-red-400/80">{apiError}</p>
          </div>
        </div>
      )}

      {/* ── Submit ── */}
      <Button
        type="submit"
        size="lg"
        isLoading={isLoading}
        leftIcon={<Calculator size={15} />}
        className="w-full"
      >
        {isLoading ? 'Calculating…' : 'Calculate Break-Even'}
      </Button>
    </form>
  );
}
