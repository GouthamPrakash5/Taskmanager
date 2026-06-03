# Folder Structures — Backend & Frontend

## Backend Structure

```
backend/
├── src/
│   ├── app.ts                          # Express app bootstrap
│   ├── server.ts                       # HTTP + Socket.IO server entry
│   ├── config/
│   │   ├── index.ts                    # Env config with validation
│   │   ├── database.ts
│   │   ├── redis.ts
│   │   ├── aws.ts
│   │   ├── jwt.ts
│   │   └── swagger.ts
│   │
│   ├── shared/
│   │   ├── constants/
│   │   │   ├── enums.ts
│   │   │   ├── permissions.ts
│   │   │   └── errorCodes.ts
│   │   ├── types/
│   │   │   ├── express.d.ts              # Extended Request types
│   │   │   └── common.types.ts
│   │   ├── utils/
│   │   │   ├── apiResponse.ts
│   │   │   ├── pagination.ts
│   │   │   ├── slugify.ts
│   │   │   └── dateUtils.ts
│   │   ├── errors/
│   │   │   ├── AppError.ts
│   │   │   ├── ValidationError.ts
│   │   │   └── NotFoundError.ts
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   ├── rbac.middleware.ts
│   │   │   ├── validate.middleware.ts
│   │   │   ├── rateLimiter.middleware.ts
│   │   │   ├── audit.middleware.ts
│   │   │   ├── sanitize.middleware.ts
│   │   │   ├── csrf.middleware.ts
│   │   │   ├── upload.middleware.ts
│   │   │   ├── errorHandler.middleware.ts
│   │   │   └── requestId.middleware.ts
│   │   └── events/
│   │       ├── eventBus.ts
│   │       └── domainEvents.ts
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   │   ├── connection.ts
│   │   │   └── plugins/
│   │   │       ├── softDelete.plugin.ts
│   │   │       └── timestamps.plugin.ts
│   │   ├── redis/
│   │   │   ├── client.ts
│   │   │   └── cache.service.ts
│   │   ├── queue/
│   │   │   ├── queueManager.ts
│   │   │   ├── producers/
│   │   │   └── workers/
│   │   ├── storage/
│   │   │   └── s3.service.ts
│   │   ├── email/
│   │   │   ├── mailer.service.ts
│   │   │   └── templates/
│   │   ├── pdf/
│   │   │   ├── pdf.service.ts
│   │   │   └── templates/
│   │   ├── socket/
│   │   │   ├── socketServer.ts
│   │   │   ├── socketAuth.middleware.ts
│   │   │   └── handlers/
│   │   └── logger/
│   │       └── winston.logger.ts
│   │
│   └── modules/
│       ├── auth/
│       │   ├── domain/
│       │   │   ├── entities/
│       │   │   └── events/
│       │   ├── application/
│       │   │   ├── dto/
│       │   │   ├── services/
│       │   │   └── validators/
│       │   ├── infrastructure/
│       │   │   ├── models/
│       │   │   └── repositories/
│       │   └── presentation/
│       │       ├── controllers/
│       │       └── routes/
│       │
│       ├── rbac/
│       │   ├── domain/
│       │   ├── application/
│       │   ├── infrastructure/
│       │   └── presentation/
│       │
│       ├── users/
│       ├── organization/               # departments, teams
│       ├── projects/
│       ├── sprints/
│       ├── tasks/
│       ├── tickets/
│       ├── hr/
│       │   ├── attendance/
│       │   ├── leaves/
│       │   ├── salary/
│       │   ├── offerLetters/
│       │   └── documents/
│       ├── chat/
│       ├── notifications/
│       ├── analytics/
│       ├── workflow/
│       └── audit/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── fixtures/
│   └── helpers/
│
├── scripts/
│   ├── seed.ts
│   └── migrate.ts
│
├── Dockerfile
├── docker-compose.yml
├── ecosystem.config.js                 # PM2
├── package.json
├── tsconfig.json
├── jest.config.ts
└── .env.example
```

### Module Internal Structure (Standard Template)

Every feature module follows this structure:

```
modules/{moduleName}/
├── domain/
│   ├── entities/           # Pure domain objects / interfaces
│   ├── enums/
│   ├── events/             # Domain event definitions
│   └── rules/              # Business rule validators
├── application/
│   ├── dto/                # Request/Response DTOs
│   ├── validators/         # Zod schemas
│   ├── services/           # Business logic
│   └── mappers/            # Entity ↔ DTO mappers
├── infrastructure/
│   ├── models/             # Mongoose schemas
│   └── repositories/       # Repository implementations
└── presentation/
    ├── controllers/
    ├── routes/
    └── swagger/            # OpenAPI path definitions
```

---

## Frontend Structure

```
frontend/
├── public/
│   ├── favicon.ico
│   └── manifest.json
│
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── vite-env.d.ts
│   │
│   ├── app/
│   │   ├── router/
│   │   │   ├── index.tsx
│   │   │   ├── routes.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   └── RoleGuard.tsx
│   │   ├── providers/
│   │   │   ├── AppProviders.tsx
│   │   │   ├── QueryProvider.tsx
│   │   │   ├── ThemeProvider.tsx
│   │   │   └── SocketProvider.tsx
│   │   └── store/
│   │       ├── authStore.ts
│   │       ├── uiStore.ts
│   │       └── socketStore.ts
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── ui/                     # Shadcn components
│   │   │   ├── layout/
│   │   │   │   ├── AppLayout.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── Header.tsx
│   │   │   │   └── Breadcrumbs.tsx
│   │   │   ├── data-table/
│   │   │   ├── forms/
│   │   │   ├── charts/
│   │   │   └── feedback/
│   │   │       ├── LoadingSpinner.tsx
│   │   │       ├── ErrorBoundary.tsx
│   │   │       └── ToastNotifications.tsx
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   ├── usePermissions.ts
│   │   │   ├── useDebounce.ts
│   │   │   └── useMediaQuery.ts
│   │   ├── lib/
│   │   │   ├── apiClient.ts
│   │   │   ├── socketClient.ts
│   │   │   ├── queryClient.ts
│   │   │   └── utils.ts
│   │   ├── types/
│   │   │   ├── api.types.ts
│   │   │   └── common.types.ts
│   │   ├── constants/
│   │   │   ├── permissions.ts
│   │   │   ├── routes.ts
│   │   │   └── enums.ts
│   │   └── schemas/                    # Zod validation schemas
│   │
│   ├── features/
│   │   ├── auth/
│   │   │   ├── pages/
│   │   │   │   ├── LoginPage.tsx
│   │   │   │   ├── RegisterPage.tsx
│   │   │   │   ├── ForgotPasswordPage.tsx
│   │   │   │   └── ResetPasswordPage.tsx
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   │   ├── useLogin.ts
│   │   │   │   └── useRegister.ts
│   │   │   └── api/
│   │   │       └── authApi.ts
│   │   │
│   │   ├── dashboard/
│   │   │   ├── pages/
│   │   │   │   ├── AdminDashboard.tsx
│   │   │   │   ├── HRDashboard.tsx
│   │   │   │   ├── TeamLeadDashboard.tsx
│   │   │   │   ├── MemberDashboard.tsx
│   │   │   │   └── ClientDashboard.tsx
│   │   │   ├── components/
│   │   │   └── hooks/
│   │   │
│   │   ├── users/
│   │   ├── organization/
│   │   ├── projects/
│   │   ├── sprints/
│   │   ├── tasks/
│   │   │   ├── pages/
│   │   │   │   ├── TaskListPage.tsx
│   │   │   │   ├── TaskDetailPage.tsx
│   │   │   │   └── KanbanBoardPage.tsx
│   │   │   ├── components/
│   │   │   │   ├── KanbanBoard.tsx
│   │   │   │   ├── TaskCard.tsx
│   │   │   │   ├── TaskComments.tsx
│   │   │   │   └── TimeTracker.tsx
│   │   │   └── hooks/
│   │   │
│   │   ├── tickets/
│   │   ├── hr/
│   │   │   ├── attendance/
│   │   │   ├── leaves/
│   │   │   ├── salary/
│   │   │   ├── offer-letters/
│   │   │   └── documents/
│   │   ├── chat/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   │   ├── ChatWindow.tsx
│   │   │   │   ├── MessageList.tsx
│   │   │   │   ├── TypingIndicator.tsx
│   │   │   │   └── PresenceBadge.tsx
│   │   │   └── hooks/
│   │   │       └── useChat.ts
│   │   ├── notifications/
│   │   ├── workflow/
│   │   ├── analytics/
│   │   └── settings/
│   │
│   └── assets/
│       ├── styles/
│       │   └── globals.css
│       └── images/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── setup.ts
│
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── components.json                     # Shadcn config
├── Dockerfile
├── package.json
├── tsconfig.json
└── .env.example
```

---

## Root Monorepo Structure

```
taskmanagerAi/
├── backend/
├── frontend/
├── nginx/
│   ├── nginx.conf
│   └── ssl/
├── docker-compose.yml
├── docker-compose.prod.yml
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── deploy-staging.yml
│       └── deploy-production.yml
├── docs/
│   ├── 01-system-architecture.md
│   ├── 02-folder-structures.md
│   ├── 03-database-design.md
│   ├── 04-rbac-permission-matrix.md
│   ├── 05-socket-events.md
│   ├── 06-notification-architecture.md
│   ├── 07-redis-queue-architecture.md
│   └── 08-api-documentation.md
├── scripts/
│   └── deploy.sh
└── README.md
```
