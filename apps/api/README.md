# API

Express 5 over MySQL. Start it with `npm run dev:api` from the repository root after
`npm run db:up` and copying `.env.example` to `.env`.

## Endpoints

All under `/api`. Every response is JSON; errors are `{ "code", "message" }`.

| Method & path                      | Returns (type in `packages/shared`)                               |
| ---------------------------------- | ----------------------------------------------------------------- |
| `GET /health`                      | `{ ok: true }` when the database is reachable (no sign-in needed) |
| `GET /me`                          | `User`                                                            |
| `GET /terms`                       | `Term[]`, newest first                                            |
| `GET /me/profile`                  | `StudentProfile` (students only)                                  |
| `GET /me/sections?term=<id>`       | `CourseSection[]` (students only)                                 |
| `GET /me/todos`                    | `TodoItem[]`: upcoming unsubmitted assignments (students only)    |
| `GET /me/schedule?date=YYYY-MM-DD` | `ScheduleEntry[]` for that day (students only)                    |

## Layout

```
src/
  server.js              starts the HTTP server, shuts down cleanly
  app.js                 Express app: security middleware, routes, error handler
  config.js              reads and checks environment variables at startup
  http/                  auth (current user, roles), parameter validation, error types
  routes/                endpoint definitions
  queries/               read queries (SQL) returning the shared types
  services/transactions.js   multi-step writes: uploads, submissions, grading, enrollment
test/unit                no database needed
test/integration         needs a database with migrations and seed data
```

## Sign-in

**There is no real sign-in yet.** `AUTH_MODE=dev` signs every request in as `DEV_USER_EMAIL`
(a seeded demo student). The server refuses to start in dev mode when `NODE_ENV=production`.
Replacing this with university SSO or session sign-in is the next backend step. Only
`src/http/auth.js` changes; routes already read the user from `currentUser(req)`.

## Security rules

- The user ID comes from the session (`currentUser(req)`), never from the URL, query or body.
- SQL always uses parameters (`select(db, sql, params)`).
- Every query parameter is validated before any database work (400 on bad input).
- Errors: the client gets a safe code and message; the full error goes to the server log.
- Responses carry `Cache-Control: no-store` (student records), plus helmet security headers and
  a rate limit.
- Read the security contract at the top of `src/services/transactions.js` before adding write
  endpoints (uploads, submissions, grading).
