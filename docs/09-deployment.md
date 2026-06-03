# Deployment Guide

Production deployment uses Docker Compose with an Nginx gateway as the single entry point.

## Architecture

```
Client → gateway:80
           ├── /api/*     → api:5000 (Express)
           ├── /socket.io → api:5000 (Socket.IO)
           ├── /health    → api:5000
           └── /*         → web:80 (React SPA)
```

## Prerequisites

- Docker 24+ and Docker Compose v2
- `backend/.env` with JWT secrets (32+ characters), mail settings optional

Copy gateway-friendly URLs from the repo root:

```bash
cp .env.docker.example backend/.env
# Edit JWT_ACCESS_SECRET and JWT_REFRESH_SECRET
```

## Local production stack (port 80)

```bash
./scripts/deploy.sh
# or: docker compose -f docker-compose.prod.yml up -d --build
```

Verify:

```bash
curl http://localhost/health
curl http://localhost/ready
```

Open `http://localhost` for the SPA. API calls use same-origin `/api/v1`.

## Dev full stack (port 8080)

Runs MongoDB, Redis, API, frontend, and gateway without replacing port 80:

```bash
docker compose --profile fullstack up -d --build
```

## CI/CD

GitHub Actions (`.github/workflows/ci.yml`) on `main`, `master`, `develop`:

1. Backend typecheck, build, unit + integration tests
2. Frontend production build (`VITE_API_URL=/api/v1`)
3. Docker image builds for API and web

## Environment variables (API)

| Variable | Production note |
|----------|-----------------|
| `CLIENT_URL` | Public app URL (e.g. `https://app.example.com`) |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `MONGODB_URI` | Set by compose to `mongodb://mongodb:27017/taskmanager` |
| `REDIS_HOST` | Set by compose to `redis` |

## Frontend build args (Docker)

| Arg | Default | Purpose |
|-----|---------|---------|
| `VITE_API_URL` | `/api/v1` | Relative API base behind gateway |
| `VITE_SOCKET_URL` | *(empty)* | Uses `window.location.origin` for Socket.IO |

## AWS / EC2 (outline)

1. Provision EC2 with Docker; open 80/443
2. Use MongoDB Atlas and ElastiCache (or managed Redis) — update `MONGODB_URI` / `REDIS_*` in `backend/.env`
3. Run `docker compose -f docker-compose.prod.yml up -d --build`
4. Terminate TLS at ALB or add SSL config under `nginx/ssl/` (not included by default)

## Health checks

- **Liveness**: `GET /health` — process up
- **Readiness**: `GET /ready` — MongoDB connected; Redis optional (503 if Redis down)

Gateway proxies both paths without the `/api` prefix.
