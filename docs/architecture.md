# Architecture

How the code is organized, the rules that keep it maintainable, and step-by-step recipes for
the most common changes. The rules are enforced by tools, so breaking one fails `npm run check`.

## The big picture

```
Browser ── React web app (apps/web)
              │  LmsApi interface (packages/shared)
              ├── mock client: in-memory demo data (default)
              └── HTTP client ── /api ── Express API (apps/api) ── MySQL (db/)
```

- **`packages/shared`** holds the domain types (`CourseSection`, `StudentProfile`, …) and the
  `LmsApi` interface. It is the contract between the web app and the API. Change a shape here
  and the compiler flags every place in both apps that must change.
- **The web app never calls `fetch` directly.** Components use hooks from
  `shared/api/hooks.ts`, which call `api`, which is the mock or the HTTP client depending on
  `VITE_API_MODE`. That is why the UI could be built before the database existed.

## Web app layout (`apps/web/src`)

```
app/                 startup, providers, routes, app shell (sidebar), error boundary
features/<name>/     one folder per area of the product: home, profile, settings, courses
shared/
  ui/                building blocks: Button, IconButton, Card, Chip, Avatar, Skeleton,
                     StateBox, ToggleRow, SegmentedControl, icons
  layout/            PageHeader, PageBody, ComingSoonPage, sidebar toggle
  api/               LmsApi clients and React Query hooks
  navigation/        pages.ts: the single list of pages
  preferences/       user settings (theme, accessibility, hidden pages)
  lib/               small helpers: dates, storage, class names
styles/              tokens.css (colors, sizes) and base.css (element defaults)
```

### Import rules (checked by `npm run check:boundaries`)

| Code in…          | may import from…                                       |
| ----------------- | ------------------------------------------------------ |
| `app/`            | anything                                               |
| `features/X/`     | `shared/`, `styles/`, and its own folder `features/X/` |
| `shared/`         | `shared/` and `styles/` only                           |
| `packages/shared` | nothing outside itself                                 |

Features never import each other. If two features need the same thing, move it to `shared/`.
This keeps each feature removable and changeable without breaking others.

Always import across folders with the `@/` alias (`@/shared/ui/Button`), never long `../../`
paths.

## Styling

- **Tokens first.** Every color, radius and shadow is a CSS variable in `styles/tokens.css`,
  with light and dark values. Components never hard-code colors, so the dark theme and future
  rebranding only touch that one file.
- **One CSS Module per component** (`Thing.module.css` next to `Thing.tsx`). Class names are
  scoped automatically, so two components can both have a `.title` without clashing.
- **Global CSS is limited to** `tokens.css`, `base.css` (element defaults) and three utility
  classes: `sr-only`, `muted`, `tabular`.
- **Cascade layers.** Base styles and `shared/ui` styles live in CSS layers (`@layer base, ui`).
  Feature and app styles are unlayered, so they always win. To adjust a shared component in one
  place, pass a `className` from your feature's module and it will override cleanly, no matter
  which stylesheet loads first.
- **The highlight-contrast setting** puts `data-hover="strong"` on `<html>`. Each component
  styles its own strong hover with `:global([data-hover="strong"]) .thing:hover`.

## Recipes

### Add a page

1. Add an entry to `PAGES` in `apps/web/src/shared/navigation/pages.ts`: id, path, title, who
   can see it (`roles`), and `nav` if it belongs in the sidebar (`hideable` if users can hide it).
2. Build the page in `features/<name>/<Name>Page.tsx`.
3. Map the id to the page in `ELEMENTS` in `app/routes.tsx` (lazy-load it like the others).
   Forgetting this is a compile error.
4. Link to it with `pathTo('<id>')`, never a typed path.
5. Add a browser test in `apps/web/e2e/`.

The sidebar, the router and the Settings navigation toggles all update automatically.

### Get new data from the server

1. Add or change the type in `packages/shared/src/domain.ts`.
2. Add the method to `LmsApi` in `packages/shared/src/api.ts`. The compiler now lists every
   client missing it.
3. Implement it in `apps/web/src/shared/api/mockClient.ts` and `httpClient.ts`.
4. Add a hook in `shared/api/hooks.ts`, with its cache key in `queryKeys`.
5. Add the endpoint in `apps/api` (see below).

### Add an API endpoint

1. Write the query in `apps/api/src/queries/` using `select()` and parameters (`?`), never
   string-building. Annotate the return type with the shared type
   (`@returns {Promise<import('@lms/shared').Thing>}`) so `npm run typecheck` checks the shape.
2. Add the route in `apps/api/src/routes/`. Take the user from `currentUser(req)`, never from
   the request. Validate every parameter with `intParam` / `dateParam` (or add a validator).
   Restrict by role with `requireRole`.
3. Add an integration test in `apps/api/test/integration/` asserting the exact JSON.

### Change the database schema

1. Add a new numbered file in `db/migrations/` (for example `0003_add_assignment_files.sql`).
   Never edit a migration that has already been applied anywhere.
2. Update `db/seeds/` if the demo data needs it.
3. Locally: `npm run db:reset`. CI applies every migration to a fresh MySQL on each push.

### Add a user setting

1. Add the field and its default to `Settings` / `DEFAULT_SETTINGS` in
   `shared/preferences/settings.tsx`, and teach `sanitize` to read it.
2. If the stored shape changes incompatibly, bump `SETTINGS_VERSION` and convert old data in
   `sanitize`.
3. Add the control to `features/settings/SettingsPage.tsx`.

## Saved browser data

Every key the app stores is listed in `shared/lib/storageKeys.ts`. The theme is applied by a
small script in `index.html` before React loads, so pages never flash the wrong theme.

## Testing

| Layer                  | Tool                     | Where                                                |
| ---------------------- | ------------------------ | ---------------------------------------------------- |
| Pure logic, components | Vitest + Testing Library | `*.test.ts(x)` next to the code                      |
| API (no database)      | Node test runner         | `apps/api/test/unit`                                 |
| API + MySQL            | Node test runner         | `apps/api/test/integration`                          |
| Whole app in a browser | Playwright               | `apps/web/e2e` (`@connected` tests use the real API) |

Browser tests find elements the way a screen reader does (by role and accessible name), so they
double as accessibility checks and keep working when styling changes. They freeze the clock on
a school day so dates and the schedule are the same on every run.

## Security rules (summary)

- The user ID always comes from the server-side session, never from the request.
- SQL always uses parameters.
- API errors never include internal details; the full error goes to the server log.
- Student data responses are never cached (`Cache-Control: no-store`).
- Only fake data in the repository (FERPA).

See the header of `apps/api/src/services/transactions.js` for the full contract.
