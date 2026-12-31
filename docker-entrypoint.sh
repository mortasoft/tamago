#!/bin/sh
set -e

if [ "$1" = "node" ] && [ "$2" = "server.js" ]; then
  echo "[entrypoint] Aplicando migraciones de MariaDB..."
  node dist/migrate.mjs
fi

exec "$@"
