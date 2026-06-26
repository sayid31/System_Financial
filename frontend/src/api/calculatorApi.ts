// =============================================================================
// src/api/calculatorApi.ts — API Layer
// =============================================================================
// ARCHITECTURE DECISION: Isolate ALL network calls in an `api/` directory.
//
// Components never call `fetch` or `axios` directly. They call typed functions
// from this module. Benefits:
//   1. The base URL lives in ONE place — change it once for all environments
//   2. Error handling/logging is centralized here, not scattered in components
//   3. Easy to mock in tests: `jest.mock('@/api/calculatorApi')`
//   4. If the API shape changes, you update this file, TypeScript errors
//      guide you to every callsite that needs updating
// =============================================================================

import axios, { AxiosError } from 'axios';
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  CreateProjectionRequest,
  ProjectionResult,
} from '../types/index';

// ---------------------------------------------------------------------------
// Axios Instance
// ---------------------------------------------------------------------------
// BASE URL STRATEGY — two environments, one config:
//
// DEVELOPMENT (default):
//   VITE_API_BASE_URL is empty / not set → baseURL is ''
//   axios sends POST /api/v1/calculate to http://localhost:5173/api/v1/calculate
//   Vite dev server proxies that request to http://localhost:3001/api/v1/calculate
//   Browser sees same-origin → zero CORS issues
//
// PRODUCTION:
//   Set VITE_API_BASE_URL=https://api.yourdomain.com in your deployment env
//   axios sends POST https://api.yourdomain.com/api/v1/calculate directly
//   Your backend must allow that frontend origin via CORS headers
//
// The Vite proxy is a DEV-ONLY convenience. In production, you either set this
// env var, or put nginx in front of both services to handle routing.
const apiClient = axios.create({
  baseURL: import.meta.env['VITE_API_BASE_URL'] ?? '',
  timeout: 10_000, // 10 second timeout — fail fast rather than hang
  headers: {
    'Content-Type': 'application/json',
  },
});

// ---------------------------------------------------------------------------
// Response Interceptor — Global Error Normalization
// ---------------------------------------------------------------------------
// Every failed request passes through this interceptor before the calling
// code sees it. We normalize the error into a consistent shape so components
// just check `error.message` instead of drilling into axios internals.
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    // The server responded with a non-2xx status (400, 422, 500, etc.)
    if (error.response?.data?.error) {
      const serverError = error.response.data.error;
      // Re-throw a plain Error with the server's message so the hook can display it
      return Promise.reject(
        Object.assign(new Error(serverError.message), {
          code: serverError.code,
          details: serverError.details,
          statusCode: error.response.status,
        })
      );
    }

    // Network error (server is down, CORS failure, timeout)
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new Error('Request timed out. Is the backend server running?'));
    }
    if (!error.response) {
      return Promise.reject(
        new Error(
          'Cannot reach the API. In development, ensure the backend is running on port 3001 ' +
          'and the Vite dev server is proxying /api correctly.'
        )
      );
    }

    return Promise.reject(error);
  }
);

// ---------------------------------------------------------------------------
// Typed API Functions
// ---------------------------------------------------------------------------

/**
 * POST /api/v1/calculate
 * Sends financial inputs, receives BEP + ROI results.
 */
export async function createProjection(
  payload: CreateProjectionRequest
): Promise<ProjectionResult> {
  const response = await apiClient.post<ApiSuccessResponse<ProjectionResult>>(
    '/api/v1/calculate',
    payload
  );
  return response.data.data;
}

/**
 * GET /api/v1/projects/:projectId/projections
 * Retrieves historical projection runs for a project.
 */
export async function getProjectProjections(projectId: string): Promise<ProjectionResult[]> {
  const response = await apiClient.get<ApiSuccessResponse<ProjectionResult[]>>(
    `/api/v1/projects/${projectId}/projections`
  );
  return response.data.data;
}
