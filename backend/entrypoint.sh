#!/bin/sh
set -e

echo "Waiting for database to be ready..."
until nc -z database 5432; do
  sleep 2
done

echo "Running database migrations..."
npx node-pg-migrate up \
  --migrations-dir migrations \
  --database-url "$DATABASE_URL"

echo "Running seed data..."
node src/utils/runSeeds.js

echo "Starting backend server..."
node src/index.js
