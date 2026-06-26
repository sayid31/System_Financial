// =============================================================================
// src/controllers/calculatorController.ts — HTTP Controller Layer
// =============================================================================
// ARCHITECTURE DECISION: The Controller Layer
//
// The controller's ONLY job is HTTP translation:
//   1. Extract data from the request (req.body, req.params, req.query)
//   2. Call a service function with plain arguments
//   3. Send the result back as an HTTP response
//
// Controllers do NOT contain business logic. They do NOT touch the database.
// They are thin HTTP adapters over the service layer.
//
// This means if you wanted to expose the same functionality as a CLI command,
// a GraphQL resolver, or a gRPC handler, you'd write a new adapter (controller)
// that calls the SAME service functions. Zero business logic duplication.
//
// PATTERN: We use async controller functions with try/catch → next(err).
// The `next(err)` call routes the error to our globalErrorHandler middleware,
// which sends a consistent error response shape.
// =============================================================================

import { NextFunction, Request, Response } from 'express';
import {
  createProjectionService,
  getProjectProjectionsService,
} from '../services/calculatorService.js';
import { ApiResponse, ProjectionResponse } from '../types/index.js';

// =============================================================================
// POST /api/v1/calculate
// =============================================================================
// Accepts financial inputs, runs BEP calculation, saves to DB, returns result.
// The `validateRequest(CreateProjectionSchema)` middleware already ran before
// this controller, so req.body is GUARANTEED to be valid and type-safe.
// =============================================================================
export async function createProjection(
  req: Request,
  res: Response<ApiResponse<ProjectionResponse>>,
  next: NextFunction
): Promise<void> {
  try {
    // req.body has already been validated and type-coerced by the middleware.
    // We trust it completely here — no need for additional guards.
    const projection = await createProjectionService(req.body);

    // 201 Created: the correct HTTP status for a resource being created
    const response: ApiResponse<ProjectionResponse> = {
      success: true,
      data: projection,
      message: 'Financial projection created successfully.',
    };

    res.status(201).json(response);
  } catch (err) {
    // Pass to globalErrorHandler — it formats AppErrors and unexpected errors
    next(err);
  }
}

// =============================================================================
// GET /api/v1/projects/:projectId/projections
// =============================================================================
// Returns all historical projections for a specific project.
// =============================================================================
export async function getProjectProjections(
  req: Request,
  res: Response<ApiResponse<ProjectionResponse[]>>,
  next: NextFunction
): Promise<void> {
  try {
    const { projectId } = req.params;

    // Basic guard: projectId must be a non-empty string.
    // (Route param presence is guaranteed by Express, but we validate the format.)
    if (!projectId || projectId.trim() === '') {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_PARAM', message: 'projectId param is required.' },
      } as never);
      return;
    }

    const projections = await getProjectProjectionsService(projectId);

    res.status(200).json({
      success: true,
      data: projections,
    });
  } catch (err) {
    next(err);
  }
}

// =============================================================================
// GET /api/v1/health
// =============================================================================
// Health check endpoint. Load balancers and container orchestrators (K8s, ECS)
// call this to determine if the service is alive before routing traffic to it.
// =============================================================================
export function healthCheck(req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(), // Seconds since the Node process started
      environment: process.env['NODE_ENV'] ?? 'unknown',
    },
  });
}
