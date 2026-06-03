# Task Manager & Workforce Platform — System Architecture

## 1. Executive Summary

Enterprise SaaS platform combining project management, workforce/HR operations, real-time collaboration, and workflow automation. Designed for **multi-tenant organization isolation**, **horizontal scalability**, and **thousands of concurrent users**.

---

## 2. High-Level Architecture

```mermaid
flowchart TB
    subgraph Clients
        WEB[React SPA - Vite]
        MOB[Future Mobile PWA]
    end

    subgraph Edge
        NGINX[Nginx Reverse Proxy]
        CDN[CloudFront / Static Assets]
    end

    subgraph Application["Application Tier (EC2 / Docker)"]
        API1[Express API Instance 1]
        API2[Express API Instance N]
        WS[Socket.IO Adapter]
        WORKER[BullMQ Workers]
    end

    subgraph Data
        MONGO[(MongoDB Atlas)]
        REDIS[(Redis Cluster)]
        S3[(AWS S3)]
    end

    subgraph External
        SMTP[SMTP / SES]
        ATLAS[MongoDB Atlas]
    end

    WEB --> NGINX
    MOB --> NGINX
    NGINX --> CDN
    NGINX --> API1
    NGINX --> API2
    API1 --> WS
    API2 --> WS
    WS --> REDIS
    API1 --> MONGO
    API2 --> MONGO
    API1 --> REDIS
    WORKER --> REDIS
    WORKER --> MONGO
    WORKER --> SMTP
    API1 --> S3
    WORKER --> S3
    MONGO --- ATLAS
```

---

## 3. Architectural Style

| Pattern | Application |
|---------|-------------|
| **Clean Architecture** | Domain → Application → Infrastructure → Presentation layers |
| **Feature-Based Modules** | Each bounded context is a self-contained module |
| **Repository Pattern** | Data access abstracted behind interfaces |
| **Service Layer** | Business logic isolated from HTTP and persistence |
| **Domain-Driven Design** | Bounded contexts: Auth, Projects, HR, Chat, Workflow |
| **Event-Driven** | Domain events → BullMQ → Notifications, Audit, Analytics |
| **CQRS-lite** | Read-optimized aggregation pipelines for dashboards |
| **Multi-Tenancy** | `organizationId` on all tenant-scoped collections |

---

## 4. Layered Architecture (Backend)

```
┌─────────────────────────────────────────────────────────┐
│  Presentation Layer                                      │
│  Routes → Controllers → DTO Validation (Zod)            │
│  Middleware: Auth, RBAC, RateLimit, Audit, ErrorHandler │
└─────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│  Application Layer                                       │
│  Services, Use Cases, Event Handlers, Queue Producers    │
└─────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│  Domain Layer                                            │
│  Entities, Value Objects, Domain Events, Enums, Rules    │
└─────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│  Infrastructure Layer                                    │
│  Mongoose Repositories, Redis, S3, Email, PDF, Socket    │
└─────────────────────────────────────────────────────────┘
```

---

## 5. Bounded Contexts

```mermaid
flowchart LR
    AUTH[Identity & Access]
    ORG[Organization]
    PM[Project Management]
    TM[Task Management]
    TK[Ticketing]
    HR[Human Resources]
    CHAT[Real-time Chat]
    NOTIF[Notifications]
    WF[Workflow Engine]
    AUDIT[Audit & Compliance]
    ANALYTICS[Analytics]

    AUTH --> ORG
    ORG --> PM
    PM --> TM
    PM --> TK
    ORG --> HR
    PM --> CHAT
    TK --> CHAT
    TM --> NOTIF
    TK --> NOTIF
    HR --> NOTIF
    WF --> NOTIF
    AUTH --> AUDIT
    PM --> WF
    TM --> ANALYTICS
    TK --> ANALYTICS
    HR --> ANALYTICS
```

---

## 6. Multi-Tenancy Strategy

- **Model**: Shared database, shared collections with `organizationId` discriminator
- **Enforcement**: Middleware injects `organizationId` from JWT; all repository queries scoped
- **Indexes**: Compound indexes always lead with `organizationId`
- **Super Admin**: Platform-level role (optional) for SaaS operator, separate from org Admin

---

## 7. Authentication & Session Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant R as Redis
    participant M as MongoDB

    C->>A: POST /auth/login
    A->>M: Validate credentials
    A->>R: Store refresh token (jti, userId, deviceId)
    A-->>C: accessToken (15m) + refreshToken (7d, httpOnly cookie)

    C->>A: GET /api/* (Bearer accessToken)
    A->>A: Verify JWT + load permissions

    C->>A: POST /auth/refresh
    A->>R: Validate refresh jti, rotate token
    A-->>C: New accessToken + refreshToken

    C->>A: POST /auth/logout
    A->>R: Revoke refresh jti
```

**Token Strategy**
- Access Token: JWT, 15 minutes, contains `userId`, `organizationId`, `roles`, `permissions[]`
- Refresh Token: Opaque UUID stored in Redis with TTL; rotation on each refresh
- Session Management: Redis hash `sessions:{userId}` → list of active device sessions

---

## 8. Scalability Design

| Concern | Strategy |
|---------|----------|
| API horizontal scaling | Stateless Express behind Nginx load balancer |
| WebSocket scaling | Socket.IO Redis adapter for cross-instance pub/sub |
| Background jobs | BullMQ workers (separate PM2 process / container) |
| Database reads | Aggregation pipelines + read replicas (Atlas) |
| Caching | Redis: sessions, permissions cache, presence, rate limits |
| File storage | S3 with pre-signed URLs (direct upload/download) |
| Search | MongoDB text indexes + compound filters (Phase 2: OpenSearch) |

**Target Capacity**: 5,000+ users, 500 concurrent WebSocket connections per instance, 10K req/min with 3 API instances.

---

## 9. Security Architecture

```mermaid
flowchart TD
    REQ[Incoming Request]
    REQ --> HELMET[Helmet Headers]
    HELMET --> RATE[Rate Limiter]
    RATE --> CORS[CORS Policy]
    CORS --> CSRF[CSRF - Cookie Routes]
    CSRF --> SANITIZE[Input Sanitization]
    SANITIZE --> AUTH[JWT Auth]
    AUTH --> RBAC[RBAC Guard]
    RBAC --> AUDIT[Audit Middleware]
    AUDIT --> CTRL[Controller]
```

| Control | Implementation |
|---------|----------------|
| Password hashing | bcrypt (cost factor 12) |
| JWT | RS256 (prod) / HS256 (dev), short-lived access tokens |
| XSS | DOMPurify (frontend), express-mongo-sanitize + validator (backend) |
| CSRF | Double-submit cookie for cookie-based refresh; SameSite=Strict |
| Rate limiting | express-rate-limit + Redis store (global + per-route) |
| File uploads | MIME whitelist, size limits, virus scan hook, S3 private bucket |
| Audit | Immutable audit log collection, append-only |
| RBAC | Permission strings checked at route + service level |

---

## 10. Deployment Topology (Production)

```mermaid
flowchart TB
    subgraph AWS
        R53[Route 53]
        ALB[Application Load Balancer]
        EC2A[EC2 - API + WS]
        EC2B[EC2 - Workers]
        ELASTICACHE[ElastiCache Redis]
        S3B[S3 Bucket]
        ATLAS[MongoDB Atlas M10+]
    end

    R53 --> ALB
    ALB --> EC2A
    EC2A --> ATLAS
    EC2A --> ELASTICACHE
    EC2A --> S3B
    EC2B --> ELASTICACHE
    EC2B --> ATLAS
    EC2B --> S3B
```

**Process Model (PM2)**
- `api` — Express + Socket.IO (cluster mode, instances = CPU cores)
- `worker-notifications` — BullMQ notification processor
- `worker-email` — Email delivery queue
- `worker-pdf` — PDF generation (salary slips, offer letters)
- `worker-scheduler` — Cron jobs (overdue tasks, SLA breaches, attendance)

---

## 11. Observability

- **Logging**: Winston → JSON → CloudWatch / ELK
- **Metrics**: Prometheus-compatible `/metrics` endpoint
- **Health**: `/health` (liveness), `/ready` (MongoDB + Redis connectivity)
- **Tracing**: Correlation ID (`X-Request-Id`) propagated through logs and audit
- **Error tracking**: Sentry integration (optional)

---

## 12. API Design Conventions

- Base URL: `/api/v1`
- RESTful resources with consistent response envelope:

```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100 },
  "message": "Optional human-readable message"
}
```

- Error envelope:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable",
    "details": []
  }
}
```

- Pagination: `?page=1&limit=20&sort=-createdAt`
- Filtering: query params per resource
- Soft delete: `deletedAt` field; excluded by default in queries

---

## 13. Frontend Architecture

```mermaid
flowchart TB
    subgraph App Shell
        ROUTER[React Router v7]
        LAYOUT[App Layout + Sidebar]
        GUARD[Auth + RBAC Guards]
    end

    subgraph State
        ZUSTAND[Zustand - UI/Auth State]
        RQ[TanStack Query - Server State]
        SOCKET[Socket.IO Client]
    end

    subgraph Features
        F1[Auth Module]
        F2[Projects Module]
        F3[Tasks Module]
        FN[... Feature Modules]
    end

    ROUTER --> GUARD --> LAYOUT
    LAYOUT --> Features
    Features --> RQ
    Features --> ZUSTAND
    Features --> SOCKET
    RQ --> API[REST API]
    SOCKET --> WS[WebSocket]
```

**Key Frontend Patterns**
- Feature folders with co-located components, hooks, types, schemas
- React Query for all server state; optimistic updates for Kanban drag-drop
- Zustand for auth session, sidebar, theme, socket connection state
- Zod schemas shared conceptually with backend (mirrored in frontend)
- Lazy-loaded routes per module for code splitting

---

## 14. Event-Driven Flow (Domain Events)

```mermaid
flowchart LR
    SVC[Service Layer]
    SVC --> EVT[Domain Event Emitter]
    EVT --> Q1[notifications queue]
    EVT --> Q2[audit queue]
    EVT --> Q3[analytics queue]
    EVT --> Q4[email queue]
    Q1 --> WH1[Notification Worker]
    Q2 --> WH2[Audit Worker]
    Q3 --> WH3[Analytics Worker]
    Q4 --> WH4[Email Worker]
    WH1 --> SIO[Socket.IO Emit]
    WH1 --> DB[(MongoDB)]
    WH4 --> SMTP[Email]
```

**Core Domain Events**
- `user.created`, `user.role_changed`
- `project.created`, `project.status_changed`
- `sprint.started`, `sprint.closed`
- `task.created`, `task.assigned`, `task.status_changed`, `task.overdue`
- `ticket.created`, `ticket.assigned`, `ticket.sla_breached`
- `leave.submitted`, `leave.approved`, `leave.rejected`
- `salary_slip.generated`, `offer_letter.sent`
- `workflow.stage_submitted`, `workflow.approved`, `workflow.rejected`
- `chat.message_sent`

---

## 15. Technology Decision Records (Summary)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Database | MongoDB | Flexible schema for tasks/tickets/workflows; strong aggregation |
| Cache/Queue | Redis + BullMQ | Proven Node.js stack; pub/sub for Socket.IO |
| Auth | JWT + Refresh in Redis | Stateless API, revocable sessions |
| File storage | S3 | Scalable, pre-signed URLs, lifecycle policies |
| PDF | PDFKit | Server-side generation without headless browser |
| Real-time | Socket.IO + Redis | Room-based chat, presence, typing indicators |
| Frontend state | TanStack Query + Zustand | Server/cache separation, minimal boilerplate |

---

## 16. Non-Functional Requirements

| NFR | Target |
|-----|--------|
| API response (p95) | < 200ms for CRUD, < 500ms for aggregations |
| Uptime | 99.9% |
| RPO / RTO | 1 hour / 4 hours |
| Data retention | Audit logs: 7 years; soft-deleted records: 90 days |
| Backup | MongoDB Atlas continuous backup + daily S3 export |
| GDPR readiness | Data export, user deletion cascade, consent tracking |

---

## 17. Implementation Phases (Post-Approval)

| Phase | Modules | Duration Estimate |
|-------|---------|-------------------|
| 1 | Foundation, Auth, RBAC | Week 1-2 |
| 2 | Users, Projects, Sprints, Tasks | Week 3-5 |
| 3 | Ticketing, HR | Week 6-8 |
| 4 | Chat, Notifications | Week 9-10 |
| 5 | Analytics, Workflow | Week 11-12 |
| 6 | Frontend (parallel from Phase 2) | Week 3-12 |
| 7 | DevOps, Testing, Hardening | Week 13-14 |

---

*Document Version: 1.0 — Pending Architecture Approval*
