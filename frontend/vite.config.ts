import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// =============================================================================
// vite.config.ts
// =============================================================================
// We export a FUNCTION rather than a plain object so Vite passes us `mode`
// ('development' | 'production'). This lets us call `loadEnv()` to read
// .env files BEFORE the config is evaluated — necessary for using env vars
// inside the config itself (e.g., the proxy target URL).
//
// Without this pattern, `process.env.VITE_*` variables are undefined here
// because Vite hasn't loaded them yet at config evaluation time.
// =============================================================================
export default defineConfig(({ mode }) => {
  // Load .env, .env.local, .env.[mode] — same files Vite loads for the app,
  // but made available to the config itself. Third arg '' = load ALL vars,
  // not just VITE_* prefixed ones (we need that for non-VITE_ server config).
  const env = loadEnv(mode, process.cwd(), '');

  // The backend URL used by the dev proxy. Falls back to localhost:3001.
  // Override in .env.local: BACKEND_URL=http://my-staging-api.com
  const BACKEND_URL = env['BACKEND_URL'] ?? 'http://localhost:3001';

  return {
    plugins: [react()],

    server: {
      port: 5173,

      // -----------------------------------------------------------------------
      // DEV PROXY — The key to zero-CORS local development
      // -----------------------------------------------------------------------
      // PROBLEM: Browser enforces the Same-Origin Policy. A fetch from
      // http://localhost:5173 to http://localhost:3001 is cross-origin, so the
      // browser sends an OPTIONS preflight and blocks the request unless the
      // backend sends the right CORS headers.
      //
      // SOLUTION: The Vite dev server acts as a reverse proxy. When the browser
      // makes a request to http://localhost:5173/api/*, Vite intercepts it
      // server-side (no browser involvement) and forwards it to localhost:3001.
      // From the browser's perspective, the API IS on port 5173 — same origin,
      // no CORS check, no preflight.
      //
      // IN PRODUCTION: This proxy doesn't exist. Instead:
      //   Option A — nginx reverse proxy in front of both services (most common)
      //   Option B — Set VITE_API_BASE_URL=https://api.yourdomain.com so axios
      //              targets the backend directly (backend must then set CORS headers)
      //
      // The `calculatorApi.ts` reads VITE_API_BASE_URL. If it's empty, axios
      // uses relative paths (/api/v1/...) which this proxy handles. If it's set,
      // axios targets that URL directly.
      // -----------------------------------------------------------------------
      proxy: {
        '/api': {
          target: BACKEND_URL,
          // changeOrigin rewrites the `Host` header to match the target.
          // Required when the backend validates the Host header (common in prod).
          changeOrigin: true,

          // secure: false allows self-signed certificates in local HTTPS dev
          // environments. Remove or set to true in production.
          secure: false,
        },
      },
    },
  };
});
