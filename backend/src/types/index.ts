// =============================================================================
// src/types/index.ts — Shared TypeScript Types & Interfaces
// =============================================================================
// ARCHITECTURE DECISION: Centralizing types in one file avoids circular imports
// and makes it trivial to find "what shape does this data have?" anywhere in
// the codebase. In a larger project, you'd split this into domain-specific
// files (calculator.types.ts, user.types.ts), but one file is appropriate here.
// =============================================================================

// =============================================================================
// REQUEST PAYLOAD TYPES
// These mirror the Zod schemas in the validation middleware. TypeScript types
// are inferred from Zod at runtime, but we also define them explicitly here
// for IDE auto-completion throughout the codebase.
// =============================================================================

/**
 * The raw POST body for creating a new financial calculation.
 * All number fields arrive as JSON numbers (not strings).
 */
export interface CreateProjectionBody {
  projectName: string;         // Human-readable name for this analysis scenario
  description?: string;        // Optional context (e.g., "Q3 2025 Conservative")
  initialCapital: number;      // Starting investment / seed money ($)
  fixedCosts: number;          // Monthly/periodic costs regardless of sales (rent, salaries)
  variableCostPerUnit: number; // Cost to produce exactly one unit (materials, labor)
  pricePerUnit: number;        // Revenue from selling exactly one unit
  projectedUnits?: number;     // Optional: expected units sold in the projection period
}

// =============================================================================
// BUSINESS LOGIC / SERVICE TYPES
// These represent the "pure" calculated output from the service layer,
// before it's been saved to the DB or formatted for the HTTP response.
// =============================================================================

/**
 * The output of the calculator service — purely computed values.
 * No DB IDs, no HTTP concerns. Just the math results.
 */
export interface CalculationResult {
  contributionMargin: number;  // pricePerUnit - variableCostPerUnit
  bepUnits: number;            // Fixed costs / contribution margin
  bepRevenue: number;          // bepUnits × pricePerUnit

  // These are null if the caller didn't provide projectedUnits
  projectedRevenue: number | null;
  projectedProfit: number | null;
  roi: number | null;
}

// =============================================================================
// API RESPONSE TYPES
// What the client receives as JSON. We shape the response explicitly rather
// than returning raw Prisma model objects, which prevents accidental exposure
// of internal fields and decouples the API contract from the DB schema.
// =============================================================================

/**
 * Standard success response wrapper.
 * Every successful API response has this envelope shape.
 *
 * Using a consistent envelope lets the frontend write ONE response handler
 * instead of handling ad-hoc shapes per endpoint.
 */
export interface ApiResponse<T> {
  success: true;
  data: T;
  message?: string;
}

/**
 * Standard error response wrapper.
 */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;    // Machine-readable error code (e.g., "VALIDATION_ERROR")
    message: string; // Human-readable description
    details?: unknown; // Optional: Zod validation error array, etc.
  };
}

/**
 * The full projection response shape returned to the client.
 * Maps to the Prisma FinancialProjection model, but explicitly typed
 * so we control exactly what leaves the server.
 */
export interface ProjectionResponse {
  id: string;
  createdAt: string; // ISO 8601 date string (JSON serializes Date to string)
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
