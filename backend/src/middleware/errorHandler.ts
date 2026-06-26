// =============================================================================
// src/middleware/errorHandler.ts — Global Error Handler
// =============================================================================
// ARCHITECTURE DECISION: Centralized error handling.
//
// Express has a special 4-argument middleware signature: (err, req, res, next).
// When ANY route or middleware calls `next(error)`, Express skips all regular
// middleware and jumps directly to THIS handler.
//
// WHY THIS PATTERN?
//   Without this, you'd write try/catch + res.status(500).json(...) in EVERY
//   controller. That's 50 lines of copy-pasted error handling. With this pattern,
//   controllers just throw and the error handler formats the response consistently.
//
// In production, this is also where you'd integrate error monitoring
// (Sentry, Datadog, etc.) — one place to catch ALL unhandled errors.
// =============================================================================

import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiErrorResponse } from '../types/index.js';

// =============================================================================
// Custom Application Error
// =============================================================================
// By extending the built-in Error class, we can attach extra context (HTTP
// status code, machine-readable error code) to thrown errors.
//
// Usage in a controller: `throw new AppError('Project not found', 404, 'NOT_FOUND')`
// =============================================================================
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = 'INTERNAL_ERROR'
  ) {
    super(message);
    this.name = 'AppError';
    // Restore the prototype chain (required when extending built-in classes in TS)
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

// =============================================================================
// Global Error Handler Middleware
// =============================================================================
// IMPORTANT: Express identifies error-handling middleware by the 4-argument
// signature. You MUST include `_next` even if unused — TypeScript + Express
// will not recognize it as an error handler without it.
// =============================================================================
export function globalErrorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  // --- Log the error server-side for debugging ---
  // In production, replace this with a structured logger (Winston, Pino)
  // that ships logs to a log aggregation service (Datadog, Logtail, etc.)
  console.error(`[ERROR] ${req.method} ${req.path}`, {
    name: err.name,
    message: err.message,
    stack: process.env['NODE_ENV'] === 'development' ? err.stack : undefined,
  });

  // --- Handle Zod Validation Errors ---
  // ZodError is thrown by the validateRequest middleware when the request body
  // doesn't match the schema. We format it into a 400 with field-level detail.
  if (err instanceof ZodError) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request body failed validation.',
        details: err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        })),
      },
    };
    res.status(400).json(body);
    return;
  }

  // --- Handle Custom Application Errors ---
  if (err instanceof AppError) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  // --- Fallback: Unknown / Unexpected Errors ---
  // We deliberately hide the raw error message in production to avoid
  // leaking internal implementation details to attackers.
  const body: ApiErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message:
        process.env['NODE_ENV'] === 'development'
          ? err.message
          : 'An unexpected error occurred. Please try again.',
    },
  };
  res.status(500).json(body);
}
