/// <reference types="vite/client" />

// =============================================================================
// Vite Environment Variable Type Declarations
// =============================================================================
// Vite exposes all VITE_* env vars through `import.meta.env`.
// By default TypeScript only knows about Vite's built-in vars (MODE, BASE_URL,
// DEV, PROD, SSR). We extend ImportMetaEnv here to get full type-safety and
// IDE auto-completion for our custom variables.
//
// Rules:
//   - ONLY VITE_* prefixed variables are exposed to the browser bundle.
//     Any variable without the VITE_ prefix stays server-side only.
//   - Add every custom env var you create to this interface.
//   - `readonly` prevents accidental mutation at runtime.
// =============================================================================

interface ImportMetaEnv {
  // The base URL for the API. Empty string in development (uses Vite proxy).
  // Set to your production API URL in deployment environments.
  // e.g., https://api.finsight.yourdomain.com
  readonly VITE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
