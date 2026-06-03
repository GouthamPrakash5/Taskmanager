#!/usr/bin/env bash
# Deploy full production stack locally or on a server with Docker.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f backend/.env ]]; then
  echo "Missing backend/.env — copy from backend/.env.example and configure secrets."
  exit 1
fi

echo "Building and starting production stack..."
docker compose -f docker-compose.prod.yml up -d --build

echo ""
echo "Stack running:"
echo "  App (gateway):  http://localhost"
echo "  API health:     http://localhost/health"
echo ""
docker compose -f docker-compose.prod.yml ps
