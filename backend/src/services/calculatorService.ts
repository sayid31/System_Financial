// =============================================================================
// src/services/calculatorService.ts — Business Logic Layer
// =============================================================================
// ARCHITECTURE DECISION: The Service Layer
//
// The SERVICE LAYER is the most important architectural concept to understand
// and explain in an interview. Here's the contract:
//
//   CONTROLLER: Speaks HTTP. Reads from req.body, writes to res.json().
//               Knows nothing about databases or math.
//
//   SERVICE:    Speaks business logic. Knows math formulas and DB operations.
//               Knows nothing about HTTP (no Request/Response types here).
//
//   WHY SEPARATE THEM?
//     1. TESTABILITY: You can unit test the service by calling its functions
//        directly with plain JS objects — no need to spin up an HTTP server.
//     2. REUSABILITY: A CLI script, a cron job, or a message queue consumer
//        can call the same service functions without duplicating logic.
//     3. READABILITY: The controller stays small and readable; the math logic
//        lives in one place.
// =============================================================================

import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { CalculationResult, CreateProjectionBody, ProjectionResponse } from '../types/index.js';
import { AppError } from '../middleware/errorHandler.js';

// =============================================================================
// ZOD VALIDATION SCHEMA
// =============================================================================
// ARCHITECTURE DECISION: The schema is defined in the service layer (not the
// controller or route) because validation is a business concern, not an HTTP
// concern. "A price cannot be negative" is a business rule.
//
// We export it so the route can use it with our `validateRequest` middleware.
// =============================================================================
export const CreateProjectionSchema = z.object({
  projectName: z
    .string({ required_error: 'Project name is required.' })
    .min(2, 'Project name must be at least 2 characters.')
    .max(100, 'Project name cannot exceed 100 characters.'),

  description: z.string().max(500).optional(),

  initialCapital: z
    .number({ required_error: 'Initial capital is required.' })
    .positive('Initial capital must be a positive number.'),

  fixedCosts: z
    .number({ required_error: 'Fixed costs are required.' })
    .nonnegative('Fixed costs cannot be negative.'),

  variableCostPerUnit: z
    .number({ required_error: 'Variable cost per unit is required.' })
    .nonnegative('Variable cost per unit cannot be negative.'),

  pricePerUnit: z
    .number({ required_error: 'Price per unit is required.' })
    .positive('Price per unit must be a positive number.'),

  projectedUnits: z
    .number()
    .positive('Projected units must be a positive number.')
    .optional(),
});

// Infer the TypeScript type from the schema — one source of truth
export type CreateProjectionInput = z.infer<typeof CreateProjectionSchema>;

// =============================================================================
// CORE CALCULATION FUNCTION (Pure Function)
// =============================================================================
// ARCHITECTURE DECISION: This is a PURE FUNCTION.
// It has no side effects — it doesn't write to a DB or call an API.
// Given the same inputs, it always returns the same output.
//
// Pure functions are:
//   - Trivially unit-testable (no mocking needed)
//   - Safe to run in parallel
//   - Easy to reason about in code review
//
// In a future phase, this function feeds directly into the AI analysis prompt:
//   "Given these inputs and results: ${JSON.stringify(calculate(inputs))}, analyze the risk."
// =============================================================================
export function calculateBEP(
  fixedCosts: number,
  variableCostPerUnit: number,
  pricePerUnit: number,
  initialCapital: number,
  projectedUnits?: number
): CalculationResult {
  // --- Guard: BEP is mathematically undefined when CM ≤ 0 ---
  // If you sell a unit for $10 and it costs $10 to make, you NEVER break even.
  // If you sell for $8 and it costs $10, you lose money on every sale.
  // We catch this BEFORE dividing by zero or returning a nonsensical result.
  const contributionMargin = pricePerUnit - variableCostPerUnit;

  if (contributionMargin <= 0) {
    throw new AppError(
      `Price per unit ($${pricePerUnit}) must exceed variable cost per unit ($${variableCostPerUnit}). ` +
        `Current contribution margin is $${contributionMargin.toFixed(2)}, which means ` +
        `the business loses money on every unit sold.`,
      422, // 422 Unprocessable Entity — the data is valid JSON but semantically wrong
      'NEGATIVE_CONTRIBUTION_MARGIN'
    );
  }

  // --- Break-Even Point ---
  const bepUnits = fixedCosts / contributionMargin;
  const bepRevenue = bepUnits * pricePerUnit;

  // --- Optional: Projected Unit Analysis ---
  // These are only calculated if the user provided a projected sales volume
  let projectedRevenue: number | null = null;
  let projectedProfit: number | null = null;
  let roi: number | null = null;

  if (projectedUnits !== undefined && projectedUnits > 0) {
    projectedRevenue = projectedUnits * pricePerUnit;
    const totalVariableCosts = projectedUnits * variableCostPerUnit;
    projectedProfit = projectedRevenue - fixedCosts - totalVariableCosts;

    // ROI: return on the INITIAL CAPITAL (the seed money invested)
    // A negative ROI means the projected sales don't recover the initial investment
    roi = (projectedProfit / initialCapital) * 100;
  }

  // Round to 2 decimal places for financial display
  // NOTE: In production, use a decimal library (decimal.js) to avoid IEEE 754 issues
  return {
    contributionMargin: round2(contributionMargin),
    bepUnits: round2(bepUnits),
    bepRevenue: round2(bepRevenue),
    projectedRevenue: projectedRevenue !== null ? round2(projectedRevenue) : null,
    projectedProfit: projectedProfit !== null ? round2(projectedProfit) : null,
    roi: roi !== null ? round2(roi) : null,
  };
}

// =============================================================================
// DATABASE SERVICE FUNCTION
// =============================================================================
// This function orchestrates the full "create projection" workflow:
//   1. Calculate the BEP (pure function, no side effects)
//   2. Upsert the Project (create if new, find if existing name)
//   3. Create the FinancialProjection linked to the project
//   4. Return a shaped response object
//
// ARCHITECTURE DECISION: `upsert` on Project by name.
// A real app would use a user ID to scope projects. Here, we use the name as
// the unique key per session. `upsert` = "update if exists, insert if not."
// This prevents duplicate projects when a user reruns a calculation for the
// same scenario name.
// =============================================================================
export async function createProjectionService(
  input: CreateProjectionBody
): Promise<ProjectionResponse> {
  const {
    projectName,
    description,
    initialCapital,
    fixedCosts,
    variableCostPerUnit,
    pricePerUnit,
    projectedUnits,
  } = input;

  // Step 1: Run the pure calculation (can throw AppError on invalid math)
  const calculated = calculateBEP(
    fixedCosts,
    variableCostPerUnit,
    pricePerUnit,
    initialCapital,
    projectedUnits
  );

  // Step 2 & 3: DB operations wrapped in a Prisma transaction
  // ARCHITECTURE DECISION: Prisma Transactions
  // A transaction ensures ATOMICITY: either BOTH the Project upsert AND the
  // FinancialProjection creation succeed, or NEITHER does.
  // Without a transaction, a crash between step 2 and step 3 could create
  // an orphaned Project with no projections.
  const projection = await prisma.$transaction(async (tx) => {
    // Upsert the project: find by name or create new
    const project = await tx.project.upsert({
      where: { name: projectName } as { name: string },
      update: { description: description ?? undefined },
      create: { name: projectName, description: description },
    });

    // Create the projection, linked to the project
    const newProjection = await tx.financialProjection.create({
      data: {
        projectId: project.id,
        // Inputs
        initialCapital,
        fixedCosts,
        variableCostPerUnit,
        pricePerUnit,
        projectedUnits: projectedUnits ?? null,
        // Calculated outputs (stored for history/querying)
        contributionMargin: calculated.contributionMargin,
        bepUnits: calculated.bepUnits,
        bepRevenue: calculated.bepRevenue,
        projectedRevenue: calculated.projectedRevenue,
        projectedProfit: calculated.projectedProfit,
        roi: calculated.roi,
      },
      include: { project: true }, // JOIN the project so we can return its fields
    });

    return newProjection;
  });

  // Step 4: Shape the response — explicit mapping rather than returning raw Prisma object
  // This is the "anti-corruption layer": we control exactly what the API exposes.
  return {
    id: projection.id,
    createdAt: projection.createdAt.toISOString(),
    project: {
      id: projection.project.id,
      name: projection.project.name,
      description: projection.project.description,
    },
    inputs: {
      initialCapital: projection.initialCapital,
      fixedCosts: projection.fixedCosts,
      variableCostPerUnit: projection.variableCostPerUnit,
      pricePerUnit: projection.pricePerUnit,
      projectedUnits: projection.projectedUnits,
    },
    results: {
      contributionMargin: projection.contributionMargin,
      bepUnits: projection.bepUnits,
      bepRevenue: projection.bepRevenue,
      projectedRevenue: projection.projectedRevenue,
      projectedProfit: projection.projectedProfit,
      roi: projection.roi,
    },
  };
}

// =============================================================================
// GET PROJECTIONS SERVICE
// =============================================================================
export async function getProjectProjectionsService(projectId: string): Promise<ProjectionResponse[]> {
  const projections = await prisma.financialProjection.findMany({
    where: { projectId },
    include: { project: true },
    orderBy: { createdAt: 'desc' },
  });

  if (projections.length === 0) {
    // Check if the project itself exists to give a better error message
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      throw new AppError(`Project with ID "${projectId}" not found.`, 404, 'NOT_FOUND');
    }
  }

  return projections.map((p) => ({
    id: p.id,
    createdAt: p.createdAt.toISOString(),
    project: { id: p.project.id, name: p.project.name, description: p.project.description },
    inputs: {
      initialCapital: p.initialCapital,
      fixedCosts: p.fixedCosts,
      variableCostPerUnit: p.variableCostPerUnit,
      pricePerUnit: p.pricePerUnit,
      projectedUnits: p.projectedUnits,
    },
    results: {
      contributionMargin: p.contributionMargin,
      bepUnits: p.bepUnits,
      bepRevenue: p.bepRevenue,
      projectedRevenue: p.projectedRevenue,
      projectedProfit: p.projectedProfit,
      roi: p.roi,
    },
  }));
}

// =============================================================================
// Helper
// =============================================================================
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
