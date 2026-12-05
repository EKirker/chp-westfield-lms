# Web app

React 19 + TypeScript + Vite. Layout and rules: [docs/architecture.md](../../docs/architecture.md).

```bash
npm run dev          # http://localhost:5173 (mock data)
npm test             # unit tests (Vitest)
npm run test:e2e     # browser tests (Playwright; builds first)
```

## Mock data or the real API

The app talks to the backend only through the `LmsApi` interface (`packages/shared`).

- **Mock (default):** in-memory demo data in `src/shared/api/mockClient.ts`. Works offline.
- **Real API:** put `VITE_API_MODE=http` in `apps/web/.env.local` (see `.env.example`), and start
  the API with `npm run dev:api` from the repository root. In development, Vite forwards `/api`
  to `http://localhost:4000` (change with `API_PROXY_TARGET`).

## What works

- **Home:** list and grid views from the sketches, semester picker, name filter, To-Do panel and
  day schedule. The view, semester and filter are kept in the URL.
- **Profile:** opened from the photo, name or ID in the sidebar.
- **Settings:** opened from the gear button. Highlight contrast, base theme (Light / Dark / Match
  system; the sidebar sun/moon button overrides it for the current visit only), and toggles to
  hide sidebar pages and Home panels. Saved in this browser for now.
- Pages that aren't built yet show a placeholder naming the database tables that will feed them.
