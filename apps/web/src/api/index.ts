import type { LmsApi } from './types';
import { mockApi } from './mock';

// Swap this for the real HTTP client once the Express routes exist.
export const api: LmsApi = mockApi;
