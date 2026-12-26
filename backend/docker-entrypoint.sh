#!/bin/sh
set -e

# Apply pending migrations and ensure the seeded admin exists before starting the API.
node dist/scripts/migrate.js
node dist/scripts/seedAdmin.js

exec "$@"
