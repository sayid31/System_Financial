// =============================================================================
// src/middleware/validateRequest.ts — Request Validation Middleware (Zod)
// =============================================================================
// ARCHITECTURE DECISION: Why Zod for validation?
//
//   1. TYPE-FIRST: Zod schemas double as TypeScript types. `z.infer<typeof schema>`
//      gives you a compile-time type — you write the schema ONCE and get both
//      runtime validation AND static types for free.
//
//   2. COMPOSABLE: Zod validators are pure functions you can combine, extend,
//      and reuse. `.pick()`, `.merge()`, `.partial()` all work out of the box.
//
//   3. DESCRIPTIVE ERRORS: Zod returns field-level errors in a structured array,
//      so the frontend can show per-field messages ("Price must be positive")
//      rather than a generic "Bad Request".
//
// ALTERNATIVE: You could use `express-validator` or `joi`, but Zod's TypeScript
// integration is tighter and it's the current industry standard in the TS ecosystem.
// =============================================================================

import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

/**
 * A higher-order middleware factory.
 * You call it WITH a Zod schema and it RETURNS an Express middleware function.
 *
 * Usage in routes:
 *   router.post('/calculate', validateRequest(CreateProjectionSchema), controller)
 *
 * If validation passes, the parsed (and type-coerced) data replaces req.body.
 * If validation fails, it calls next(error) → the global error handler sends a 400.
 */
export function validateRequest<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // `schema.parse()` will throw a ZodError if validation fails.
    // The globalErrorHandler catches ZodErrors and formats them into a 400 response.
    //
    // We REPLACE req.body with the parsed result because Zod applies:
    //   - Type coercion (e.g., string "5" → number 5)
    //   - Default values
    //   - Stripping of unknown fields (.strip() behavior)
    // This means req.body is now GUARANTEED to match type T after this middleware.
    const result = schema.safeParse(req.body);

    if (!result.success) {
      // Pass the ZodError to the global error handler
      next(result.error);
      return;
    }

    // Overwrite req.body with the cleaned, validated, type-safe data
    req.body = result.data;
    next();
  };
}
