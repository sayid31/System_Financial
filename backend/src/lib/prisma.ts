// =============================================================================
// src/lib/prisma.ts — Prisma Client Singleton
// =============================================================================
// ARCHITECTURE DECISION: Why a singleton?
//
// The PrismaClient opens a connection POOL to the database. If you do:
//   `new PrismaClient()` in every file that needs the DB
// ...you create N connection pools, which exhausts PostgreSQL's max_connections
// (default: 100) almost immediately in any non-trivial app.
//
// The singleton pattern ensures there is exactly ONE PrismaClient instance
// for the entire lifetime of the Node.js process.
//
// The `global.__prisma` trick prevents this from breaking in development with
// hot-reload (tsx --watch). In development, Node.js module cache is cleared on
// each reload, which would create a NEW PrismaClient on every file save.
// By stashing the instance on the `global` object (which persists across
// module reloads), we maintain one connection pool across all hot reloads.
// In production, the `global` stash is never used — `prisma` is just the
// singleton for the process lifetime.
// =============================================================================

import { PrismaClient } from '@prisma/client';

// Extend the NodeJS global type to hold our optional Prisma instance
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

// Create the client (or reuse the one stored on global in dev)
export const prisma: PrismaClient =
  global.__prisma ??
  new PrismaClient({
    log:
      process.env['NODE_ENV'] === 'development'
        ? ['query', 'info', 'warn', 'error'] // Log all SQL in dev for debugging
        : ['warn', 'error'],                  // Silent in production (performance)
  });

// In development, save the instance to global so hot-reload doesn't leak connections
if (process.env['NODE_ENV'] !== 'production') {
  global.__prisma = prisma;
}
