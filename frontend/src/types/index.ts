// =============================================================================
// src/types/index.ts — Shared Frontend Types
// =============================================================================
// These mirror the backend types from backend/src/types/index.ts.
// In a monorepo (Turborepo/Nx), you'd share ONE types package between
// frontend and backend to guarantee they stay in sync. In a decoupled repo,
// we maintain these separately and treat the API contract as the source of truth.
// =============================================================================

// --- API Request ---
export interface CreateProjectionRequest {
  projectName: string;
  description?: string;
  initialCapital: number;
  fixedCosts: number;
  variableCostPerUnit: number;
  pricePerUnit: number;
  projectedUnits?: number;
}

// --- API Response (mirrors backend ProjectionResponse) ---
export interface ProjectionResult {
  id: string;
  createdAt: string;
  project: {
    id: string;
    name: string;
    description: string | null;
  };
  inputs: {
    initialCapital: number;
    fixedCosts: number;
    variableCostPerUnit: number;
    pricePerUnit: number;
    projectedUnits: number | null;
  };
  results: {
    contributionMargin: number;
    bepUnits: number;
    bepRevenue: number;
    projectedRevenue: number | null;
    projectedProfit: number | null;
    roi: number | null;
  };
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

// --- Form State ---
// String fields because HTML inputs always return strings.
// We convert to numbers before sending to the API.
export interface FormValues {
  projectName: string;
  description: string;
  initialCapital: string;
  fixedCosts: string;
  variableCostPerUnit: string;
  pricePerUnit: string;
  projectedUnits: string;
}

// Per-field validation errors
export type FormErrors = Partial<Record<keyof FormValues, string>>;
