#!/bin/bash
# Runs once, the first time the MySQL container starts with an empty data volume
# (see docker-compose.yml). Applies every migration, then the demo seed data.
set -euo pipefail
for f in /lms-db/migrations/*.sql /lms-db/seeds/*.sql; do
  echo "lms: applying ${f}"
  mysql --default-character-set=utf8mb4 -uroot -p"${MYSQL_ROOT_PASSWORD}" "${MYSQL_DATABASE}" < "${f}"
done
