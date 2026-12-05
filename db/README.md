# Database

MySQL 8.4 (8.0.19 or newer works).

## Layout

- `migrations/`: every schema change, as a numbered SQL file. Files are applied in order and are
  never edited after they have been applied anywhere; a change is always a new file
  (`0003_…sql`). See [decision 0005](../docs/decisions/0005-database-migrations-and-ci-mysql.md).
- `seeds/`: demo data (fake people only). Due dates are relative to when the seed is loaded.
- `docker-init.sh`: applies migrations then seeds when the Docker database first starts.

## Local database

With Docker Desktop, from the repository root:

```bash
npm run db:up      # start MySQL on 127.0.0.1:3306 and load everything (first start only)
npm run db:reset   # delete the data and start again from the migrations and seeds
npm run db:down    # stop it (data is kept)
```

The defaults (`lms` database, user `lms_app`, password `change-me`) match `apps/api/.env.example`.

Without Docker, create the database yourself, then apply the files in order:

```bash
mysql -u root -p -e "CREATE DATABASE lms CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
mysql -u root -p -e "CREATE USER 'lms_app'@'localhost' IDENTIFIED BY 'change-me'; GRANT ALL ON lms.* TO 'lms_app'@'localhost';"
for f in db/migrations/*.sql db/seeds/*.sql; do mysql --default-character-set=utf8mb4 -u lms_app -p lms < "$f"; done
```

## Conventions

- All timestamps are stored in UTC; the API sets `time_zone = '+00:00'` on every connection.
- Student records are FERPA-protected. Only fake data belongs in this repository.
- CI applies every migration and seed to a fresh MySQL on each push and runs the integration
  tests, so a broken migration fails the build.
