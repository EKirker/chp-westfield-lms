import type { LmsApi } from '@lms/shared';
import { httpClient } from './httpClient';
import { mockClient } from './mockClient';

/**
 * Which backend the app talks to, chosen at build time:
 *   VITE_API_MODE=http  -> the real API (apps/api)
 *   anything else       -> in-memory mock data (default, works offline)
 * Components never import a client directly; they use the hooks in ./hooks.ts.
 */
export const apiMode: 'http' | 'mock' = import.meta.env.VITE_API_MODE === 'http' ? 'http' : 'mock';
export const api: LmsApi = apiMode === 'http' ? httpClient : mockClient;
