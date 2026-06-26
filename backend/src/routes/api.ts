// =============================================================================
// src/routes/api.ts — API Route Definitions
// =============================================================================
// ARCHITECTURE DECISION: Routes are a thin wiring layer.
// They connect HTTP verbs + paths to:
//   1. Validation middleware (schema)
//   2. Controller functions (handlers)
//
// Routes do NOT contain logic. They are a routing table, not a logic layer.
//
// VERSIONING: All routes are prefixed /api/v1/...
// This is non-negotiable in production APIs. Versioning allows you to ship
// breaking changes as /v2/ while v1 clients continue working unchanged.
// The prefix itself is applied in app.ts when we mount this router.
// =============================================================================

import { Router } from 'express';
import {
  createProjection,
  getProjectProjections,
  healthCheck,
} from '../controllers/calculatorController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { CreateProjectionSchema } from '../services/calculatorService.js';

const router = Router();

// =============================================================================
// Health Check
// =============================================================================
// GET /api/v1/health
// No auth, no validation needed. Public endpoint.
router.get('/health', healthCheck);

// =============================================================================
// Financial Calculator Endpoints
// =============================================================================

/**
 * POST /api/v1/calculate
 *
 * Middleware chain:
 *   1. validateRequest(schema)  ← parses & validates req.body, calls next(ZodError) on failure
 *   2. createProjection         ← runs business logic + saves to DB, returns 201
 *
 * Request body: { projectName, description?, initialCapital, fixedCosts,
 *                 variableCostPerUnit, pricePerUnit, projectedUnits? }
 *
 * Success response: 201 { success: true, data: ProjectionResponse }
 * Error responses:
 *   400 — Validation error (missing fields, wrong types)
 *   422 — Business logic error (negative contribution margin)
 *   500 — Unexpected server error
 */
router.post('/calculate', validateRequest(CreateProjectionSchema), createProjection);

/**
 * GET /api/v1/projects/:projectId/projections
 *
 * Retrieves the history of all projection runs for a given project.
 *
 * Success response: 200 { success: true, data: ProjectionResponse[] }
 * Error responses:
 *   404 — Project not found
 *   500 — Unexpected server error
 */
router.get('/projects/:projectId/projections', getProjectProjections);

export default router;
