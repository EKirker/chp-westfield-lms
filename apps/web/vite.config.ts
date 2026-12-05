import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// With VITE_API_MODE=http the app calls /api/…; locally that is forwarded to the API server.
const apiProxy = { '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:4000' };

export default defineConfig({
  plugins: [react()],
  resolve: {
    // `@/…` always means apps/web/src/…, so imports don't depend on where a file sits.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, proxy: apiProxy },
  preview: { port: 4173, proxy: apiProxy },
});
