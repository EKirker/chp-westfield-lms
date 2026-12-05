# Westfield LMS

A learning management system for a public university, built as a Commonwealth Honors Project:
a MySQL database, a Node.js API, and a React web app.

All data in this repository is fake. Never add real student records (FERPA).

## Quick start (no database needed)

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The web app runs on built-in mock data by default.

## Run against the real database

Requires Docker Desktop.

```bash
npm run db:up                          # MySQL 8.4 with the schema and demo data
cp apps/api/.env.example apps/api/.env
npm run dev:api                        # API on http://localhost:4000/api
echo "VITE_API_MODE=http" > apps/web/.env.local
npm run dev                            # web app, now reading from MySQL
```

`npm run db:reset` wipes the database and reloads the demo data.

## Repository layout

| Folder            | What it is                                                 |
| ----------------- | ---------------------------------------------------------- |
| `apps/web`        | React + TypeScript web app (Vite)                          |
| `apps/api`        | Express API and the transactional service layer            |
| `packages/shared` | Types shared by the web app and the API (the API contract) |
| `db/migrations`   | Every schema change, as numbered SQL files                 |
| `db/seeds`        | Demo data                                                  |
| `docs`            | Architecture guide and decision records                    |
| `scripts`         | Repository checks                                          |

## Commands

| Command                           | Does                                                                              |
| --------------------------------- | --------------------------------------------------------------------------------- |
| `npm run dev` / `npm run dev:api` | Start the web app / the API with auto-reload                                      |
| `npm run check`                   | Everything below except browser tests: lint, import boundaries, types, unit tests |
| `npm run lint` / `npm run format` | Check / fix formatting and lint rules (Biome)                                     |
| `npm run typecheck`               | TypeScript across the web app, shared types and API                               |
| `npm test`                        | Unit tests (web: Vitest, API: Node test runner)                                   |
| `npm run test:e2e`                | Browser tests on mock data (Playwright)                                           |
| `npm run test:integration`        | API tests against a real database (needs `npm run db:up` and `apps/api/.env`)     |
| `npm run build`                   | Production build of the web app                                                   |

Every push runs all of these on GitHub (see `.github/workflows/ci.yml`), including the
integration and browser tests against a real MySQL database.

## Read next

- [docs/architecture.md](docs/architecture.md): how the code is organized and how to add a page,
  a feature, an endpoint or a schema change.
- [docs/decisions](docs/decisions): why the main technical choices were made.
- [apps/api/README.md](apps/api/README.md): API endpoints and security rules.
- [db/README.md](db/README.md): database setup and migration rules.

## Status

Built: Home (list and grid views, To-Do, schedule), Profile, Settings; read API for those
pages; the transaction layer for submissions, uploads, grading and enrollment.

Next: real sign-in, course pages (announcements, assignments, submit flow), professor views.
