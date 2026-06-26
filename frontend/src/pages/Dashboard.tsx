// =============================================================================
// src/pages/Dashboard.tsx — Main Dashboard Page
// =============================================================================
// ARCHITECTURE DECISION: Pages are composition layers only.
//
// A page component should:
//   1. Compose layout + feature components
//   2. Wire the custom hook to the right components
//   3. Own NO business logic or rendering details
//
// This makes pages trivially readable — you see the structure at a glance.
// The "meat" lives in the hook and the components, not the page.
// =============================================================================

import { useProjectionForm } from '../hooks/useProjectionForm';
import { ProjectionForm } from '../components/ProjectionForm';
import { ResultsPanel } from '../components/ResultsPanel';

export function Dashboard() {
  // All form + API logic lives in this hook. The page just distributes it.
  const {
    values,
    errors,
    touched,
    isLoading,
    result,
    apiError,
    handleChange,
    handleBlur,
    handleSubmit,
    resetForm,
  } = useProjectionForm();

  return (
    <div className="flex flex-1 flex-col overflow-hidden">

      {/* ── Top Bar ── */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-800/60 px-6">
        <div>
          <h1 className="text-sm font-semibold text-zinc-100">Dashboard</h1>
          <p className="text-[11px] text-zinc-500">Financial Break-Even Analyzer</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-medium text-zinc-400">API Connected</span>
          </div>
        </div>
      </header>

      {/* ── Main Content Area ── */}
      {/*
        LAYOUT DECISION: Two-column split on large screens, stacked on mobile.
        Left column (form): fixed width ~380px, doesn't grow
        Right column (results): takes remaining space, scrollable

        This pattern — fixed input panel + fluid results panel — is common in
        data tools (Figma, Linear, analytics dashboards).
      */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── LEFT: Form Panel ── */}
        <div className="w-full max-w-sm shrink-0 overflow-y-auto border-r border-zinc-800/60 p-5 lg:w-96">
          <ProjectionForm
            values={values}
            errors={errors}
            touched={touched}
            isLoading={isLoading}
            apiError={apiError}
            onChange={handleChange}
            onBlur={handleBlur}
            onSubmit={handleSubmit}
            onReset={resetForm}
            hasResult={result !== null}
          />
        </div>

        {/* ── RIGHT: Results Panel ── */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* Subtle grid background pattern */}
          <div
            className="pointer-events-none fixed inset-0 opacity-[0.015]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, rgb(255 255 255) 1px, transparent 0)`,
              backgroundSize: '32px 32px',
            }}
          />

          <ResultsPanel result={result} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
}
