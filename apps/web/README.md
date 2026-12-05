# LMS front end (demo)

React + TypeScript + Vite. The home page follows the two sketches: a **list view** (class info with
Announcements / Assignments / Grades links) and a **grid view** (compact cards), with a To-Do panel
and today's schedule on the right.

## Run it

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## What works in the demo

- Switch semester, filter by class or professor name, and toggle list/grid. All three are kept in the
  URL (e.g. `/?view=grid&term=3`), and the view choice is remembered.
- Collapse the sidebar with the button at the top left of the page.
- To-Do: check off, remove (×) and add tasks. Changes are saved in this browser only.
- Schedule: today's classes on an 8 AM–4 PM grid, with a red line for the current time. Use the
  arrows to look at other days.
- Profile page: click the photo, name or ID in the sidebar. Shows student status, GPA, credits and
  declared programs.
- Settings page (gear button in the sidebar footer):
  - Accessibility: Highlight contrast makes hover highlights much more distinct.
  - Theme: the base theme (Light / Dark / Match system) is what every visit starts with. The sun/moon
    button in the sidebar still switches themes, but only for the current visit (browser tab).
  - Design: hide any sidebar page except Home, and hide the To Do and/or Schedule panels on Home.
  - Settings save in this browser (localStorage). In the real app they would be saved to the user's
    account; that needs a `user_settings` table, which isn't in schema.sql yet.
- Every other page and course link opens a placeholder that names the tables it will use.

## All data is mock data

Everything comes from `src/api/mock.ts` through the `LmsApi` interface in `src/api/types.ts`.
The types mirror `schema.sql`. When the Express API exists, write a real client that implements
`LmsApi` with `fetch()` and swap it in at `src/api/index.ts`. The screens don't need to change.

Endpoints the home page will need:

| Function                      | Suggested route          | Tables                                                                                                               |
| ----------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `getCurrentUser`              | `GET /me`                | user_account, student                                                                                                |
| `getProfile`                  | `GET /me/profile`        | user_account, student, student_program, program, enrollment, course                                                  |
| `getTerms`                    | `GET /terms`             | term                                                                                                                 |
| `getEnrolledSections(termId)` | `GET /me/sections?term=` | enrollment, section, course, section_instructor, section_meeting, plus counts from announcement / assignment / grade |
| `getTodos`                    | `GET /me/todos`          | assignment (due, not yet submitted)                                                                                  |
| `getScheduleForDay(date)`     | `GET /me/schedule?date=` | section_meeting, enrollment                                                                                          |

## Layout

```
src/
  api/          types, mock data, React Query hooks
  components/   AppShell, Sidebar, CourseViews (row + card), TodoPanel, SchedulePanel, icons
  pages/        HomePage, ProfilePage, SettingsPage, placeholder pages
  lib/          formatting, settings + theme (settings.tsx), safe browser storage
  styles/app.css  all styles; colors are CSS variables at the top (light + dark)
```
