# Task Manager & Workforce Platform

Enterprise SaaS platform combining project management, sprint/task tracking, ticketing, HR operations, real-time chat, workflow automation, and analytics.

## Architecture Documentation

This project follows a **documentation-first** approach. Review and approve the architecture before implementation begins.

| # | Document | Description |
|---|----------|-------------|
| 1 | [System Architecture](./docs/01-system-architecture.md) | High-level design, layers, scalability, security, deployment |
| 2 | [Folder Structures](./docs/02-folder-structures.md) | Backend, frontend, and monorepo layout |
| 3 | [Database Design](./docs/03-database-design.md) | MongoDB schemas, indexes, ER diagram, aggregations |
| 4 | [RBAC Permission Matrix](./docs/04-rbac-permission-matrix.md) | Roles, permissions, access matrix |
| 5 | [Socket.IO Events](./docs/05-socket-events.md) | Real-time event architecture |
| 6 | [Notification Architecture](./docs/06-notification-architecture.md) | Multi-channel notification pipeline |
| 7 | [Redis & Queue Architecture](./docs/07-redis-queue-architecture.md) | BullMQ queues, Redis key schema |
| 8 | [API Documentation](./docs/08-api-documentation.md) | Complete REST API reference (~120+ endpoints) |
| 9 | [Deployment Guide](./docs/09-deployment.md) | Docker, Nginx gateway, CI, production env |

## Tech Stack

**Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Shadcn UI, TanStack Query, Zustand, Socket.IO Client

**Backend**: Node.js, Express, TypeScript, MongoDB, Redis, BullMQ, Socket.IO, AWS S3

**DevOps**: Docker, Nginx, PM2, GitHub Actions, AWS EC2, MongoDB Atlas

## Status

**Phase**: Modules 1–15 ✅ Complete (backend + frontend + DevOps)

**Optional next**: BullMQ workers, AWS deploy workflows, Kanban UI depth

### Module 16 — Testing (baseline)
- 100 integration + unit tests; `npm run test:smoke` for cross-module journey

### Module 15 — DevOps
- Nginx gateway: single entry for SPA + `/api/v1` + Socket.IO
- `docker-compose.prod.yml` (port 80) · `docker compose --profile fullstack` (port 8080)
- GitHub Actions CI · `scripts/deploy.sh`

### Module 14 — Frontend
- React 19 + Vite + Tailwind · auth, dashboard, core feature pages

- **100 backend tests** · **frontend build OK**

### Module 10 — Chat
- REST: DM, team, project, ticket rooms; messages; search
- Socket.IO: JWT handshake, presence, live `chat:message:new`

### Module 12 — Analytics
- Admin/HR/team-lead/member/client dashboards + project/task/ticket/attendance metrics

### Module 13 — Workflow
- 7-stage fixed pipeline (intake → release), approvals, rework

### Module 9 — HR
- Attendance, leaves, salary (components + slip generation)

### Module 11 — Notifications
- In-app notifications CRUD, unread count, preferences

- **100 tests passing**

### Module 5 — Project Management
- Projects CRUD, members, dashboard metrics stub
- Scoped access via RBAC

### Module 6 — Sprint Management
- Sprints CRUD per project, activate/close lifecycle
- Sprint board, burndown, metrics (auto-updated from tasks)
- One active sprint per project (unique index)

### Module 7 — Task Management
- Tasks CRUD with auto-generated IDs (PROJ-001)
- Kanban move, assign, subtasks, comments
- Sprint metrics sync on task changes
- **78 tests passing**

### Quick Start

### Development (recommended)

```bash
# Infrastructure
docker compose up -d mongodb redis

# Backend API
cd backend
cp .env.example .env   # configure JWT secrets (32+ chars)
npm install
npm run dev
# → http://localhost:5000

# Frontend (separate terminal)
cd frontend
cp .env.example .env
npm install
npm run dev
# → http://localhost:5173 (proxies /api and /socket.io to backend)

# Tests
cd backend && npm test
```

### Docker full stack (API + SPA via Nginx)

```bash
# Requires backend/.env (see .env.docker.example for gateway URLs)
docker compose --profile fullstack up -d --build
# → http://localhost:8080  (app + /api/v1 + websocket)

# Or production-style single port 80:
./scripts/deploy.sh
# → http://localhost
```

### E2E (Playwright RTM)

```bash
# Requires backend :5001, frontend :5173, MongoDB, Redis
npm run test:e2e
# Coverage: docs/10-playwright-rtm-missing-coverage.md (static gaps)
# Matrix after run: docs/10-playwright-rtm-coverage.md (auto-generated)
```

### CI

GitHub Actions runs on push/PR to `main`, `master`, `develop`:
- Backend typecheck, build, unit + integration tests
- Frontend production build
- Docker image builds (API + web)

### Register (API)

```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"organizationName":"Acme Corp","firstName":"John","lastName":"Doe","email":"john@acme.com","password":"SecurePass1!"}'
```

---

**Previous Phase**: Architecture Review — Approved

## Quick Links

- [ER Diagram](./docs/03-database-design.md#entity-relationship-diagram)
- [RBAC Matrix](./docs/04-rbac-permission-matrix.md#role--permission-matrix)
- [API Endpoints](./docs/08-api-documentation.md)
# Taskmanager
