# 0005: Numbered SQL migrations, tested against real MySQL in CI

**Context.** One hand-edited `schema.sql` can't be applied to an existing database without
losing data, and nothing checked that the schema or queries actually ran on MySQL.

**Decision.** Schema changes are numbered files in `db/migrations/`, never edited after being
applied. Demo data lives in `db/seeds/`. Local development uses MySQL 8.4 in Docker
(`npm run db:up`). CI starts a MySQL 8.4 service container on every push, applies all
migrations and seeds, and runs the API integration tests and connected browser tests.

**Consequences.** Migrations are applied in order by a small loop today; once there are several
environments (staging, production), adopt a migration tool that records which files have run
(for example dbmate).
