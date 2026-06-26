// =============================================================================
// src/server.ts — Application Entry Point
// =============================================================================
// This file's ONLY job: import the app, connect to the database,
// and start listening on a port.
//
// ARCHITECTURE DECISION: Graceful Shutdown
// When a container orchestrator (Kubernetes, ECS, Docker Swarm) wants to stop
// our container, it sends SIGTERM. Without graceful shutdown handling, the
// process dies immediately, potentially:
//   - Dropping in-flight HTTP requests
//   - Leaving DB transactions in an inconsistent state
//
// Our graceful shutdown:
//   1. Stops accepting NEW connections (server.close())
//   2. Waits for existing requests to finish (up to a timeout)
//   3. Disconnects from the database cleanly (prisma.$disconnect())
//   4. Exits with code 0 (success) or 1 (error)
//
// This is standard in production Node.js services.
// =============================================================================

import 'dotenv/config';
import { prisma } from './lib/prisma.js';
import { createApp } from './app.js';

const PORT = parseInt(process.env['PORT'] ?? '3001', 10);
const HOST = process.env['HOST'] ?? '0.0.0.0'; // 0.0.0.0 = accept connections from any IP

const app = createApp();

// Start the HTTP server
const server = app.listen(PORT, HOST, () => {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Financial Forecaster API — Server Started');
  console.log(`  Environment: ${process.env['NODE_ENV'] ?? 'development'}`);
  console.log(`  Listening:   http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`  Health:      http://localhost:${PORT}/api/v1/health`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
});

// =============================================================================
// Graceful Shutdown Handler
// =============================================================================
async function gracefulShutdown(signal: string): Promise<void> {
  console.log(`\n[SHUTDOWN] Received ${signal}. Starting graceful shutdown...`);

  // Phase 1: Stop accepting new HTTP connections
  server.close(async (err) => {
    if (err) {
      console.error('[SHUTDOWN] Error closing HTTP server:', err);
      process.exit(1);
    }

    console.log('[SHUTDOWN] HTTP server closed. Disconnecting from database...');

    // Phase 2: Close Prisma connection pool
    try {
      await prisma.$disconnect();
      console.log('[SHUTDOWN] Database disconnected. Exiting cleanly.');
      process.exit(0);
    } catch (dbErr) {
      console.error('[SHUTDOWN] Error disconnecting from database:', dbErr);
      process.exit(1);
    }
  });

  // Safety timeout: if graceful shutdown takes longer than 10 seconds, force exit.
  // This prevents the process from hanging indefinitely if a request is stuck.
  setTimeout(() => {
    console.error('[SHUTDOWN] Graceful shutdown timed out after 10s. Force exiting.');
    process.exit(1);
  }, 10_000);
}

// SIGTERM: sent by container orchestrators (K8s, Docker) on `docker stop`
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// SIGINT: sent when you press Ctrl+C in the terminal
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Unhandled promise rejections: catch async errors that weren't awaited
process.on('unhandledRejection', (reason: unknown) => {
  console.error('[FATAL] Unhandled Promise Rejection:', reason);
  // In production, log to Sentry/Datadog here before exiting
  process.exit(1);
});
