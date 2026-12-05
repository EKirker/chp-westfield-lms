/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'http' = talk to the real API (apps/api); anything else = mock data. See .env.example. */
  readonly VITE_API_MODE?: 'mock' | 'http';
  /** Where the API lives. Defaults to /api (proxied to the API server in development). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
