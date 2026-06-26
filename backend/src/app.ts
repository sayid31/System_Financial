// =============================================================================
// src/app.ts — Express Application Factory
// =============================================================================
// ARCHITECTURE DECISION: Separate `app.ts` from `server.ts`.
//
// app.ts: Creates and configures the Express application (middleware, routes).
//         Does NOT start listening on a port.
//
// server.ts: Imports the app and calls app.listen() with the real port.
//
// WHY SPLIT THESE?
//   Testing: Jest/Supertest can import `app` and make requests without binding
//   to a real port. Your test suite won't fail with "port already in use."
//   Clean architecture: The app "knows" about middleware and routes.
//                       The server "knows" about the port and process lifecycle.
// =============================================================================

import cors from 'cors';
import 'dotenv/config';  // Load .env into process.env — must be first import
import express, { Application, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { globalErrorHandler } from './middleware/errorHandler.js';
import apiRouter from './routes/api.js';

export function createApp(): Application {
  const app = express();

  // ===========================================================================
  // SECURITY MIDDLEWARE (applied before all routes)
  // ===========================================================================

  // --- Helmet: Sets secure HTTP response headers ---
  // ARCHITECTURE DECISION: helmet() applies ~14 security headers in one call.
  // It prevents common attacks like: Clickjacking (X-Frame-Options),
  // XSS via MIME sniffing (X-Content-Type-Options), and others.
  // In production, you'd configure the Content-Security-Policy header here.
  app.use(helmet());

  // --- CORS: Controls which origins can call this API ---
  // ARCHITECTURE DECISION: We configure CORS explicitly rather than using
  // cors() with no options (which allows ALL origins — a security risk).
  // Our React frontend runs on port 5173 (Vite default) in development.
  const allowedOrigins = (process.env['ALLOWED_ORIGINS'] ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        // Allow requests with no origin (e.g., curl, Postman, mobile apps)
        if (!requestOrigin || allowedOrigins.includes(requestOrigin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${requestOrigin} is not allowed by CORS policy.`));
        }
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true, // Required if the frontend sends cookies or auth headers
    })
  );

  // ===========================================================================
  // REQUEST PARSING MIDDLEWARE
  // ===========================================================================

  // Parse incoming JSON request bodies into req.body
  // `limit: '10kb'` prevents extremely large payloads (a basic DoS mitigation)
  app.use(express.json({ limit: '10kb' }));

  // Parse URL-encoded form data (e.g., from HTML forms)
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));

  // ===========================================================================
  // LOGGING MIDDLEWARE
  // ===========================================================================

  // Morgan logs every HTTP request: method, path, status, response time
  // 'combined' format in production (matches Apache log format — compatible with
  // most log aggregation tools). 'dev' format in development (colorized + concise).
  if (process.env['NODE_ENV'] !== 'test') {
    app.use(morgan(process.env['NODE_ENV'] === 'production' ? 'combined' : 'dev'));
  }

  // ===========================================================================
  // API ROUTES
  // ===========================================================================

  // All API routes are mounted under /api/v1/
  // The router itself defines relative paths like /health, /calculate, etc.
  // So the full paths become: /api/v1/health, /api/v1/calculate, etc.
  app.use('/api/v1', apiRouter);

  // ===========================================================================
  // 404 HANDLER
  // ===========================================================================
  // This middleware runs if NO route above matched the request.
  // It must come AFTER all routes but BEFORE the error handler.
  app.use((req: Request, res: Response, _next: NextFunction) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Cannot ${req.method} ${req.path}. This route does not exist.`,
      },
    });
  });

  // ===========================================================================
  // GLOBAL ERROR HANDLER
  // ===========================================================================
  // MUST be the LAST middleware registered. Express identifies it by its 4
  // arguments (err, req, res, next). It catches all errors passed via next(err).
  app.use(globalErrorHandler);

  return app;
}
