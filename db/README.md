# Database

MySQL 8.0.19 or newer.

## Layout

- `migrations/` – every schema change, as a numbered SQL file. Files are applied in order and are
  never edited after they have been applied anywhere; a change to the schema is always a new file
  (`0002_add_announcement_read.sql`, …).
- `seeds/` – sample data for development (not yet written; the front end uses mock data for now).

## Create a local database

```bash
mysql -u root -p -e "CREATE DATABASE lms CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
mysql -u root -p -e "CREATE USER 'lms_app'@'%' IDENTIFIED BY 'change-me'; GRANT ALL ON lms.* TO 'lms_app'@'%';"
for f in db/migrations/*.sql; do mysql -u lms_app -p lms < "$f"; done
```

Applying files by hand is fine while there is only one migration. Before the second one, adopt a
migration tool (for example `dbmate`) that records which files have already run.

## Conventions

- All timestamps are stored in UTC; the API sets `time_zone = '+00:00'` on every connection.
- Student records are FERPA-protected. Only mock data belongs in this repository.
