# Westfield LMS

A learning management system for a university, built as a Commonwealth Honors Project.

- `db/` – MySQL schema (as numbered migrations)
- `apps/api/` – Node.js service layer (transactions); the HTTP server is not built yet
- `apps/web/` – React front end, currently running on mock data

## Run the front end

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.
