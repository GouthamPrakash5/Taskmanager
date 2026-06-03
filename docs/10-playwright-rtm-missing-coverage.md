# RTM — Missing Test & Product Coverage Report

**Playwright suite:** 267 tests across 8 spec files (45 requirements × ~6 dimensions).  
**Auto-run matrix:** `docs/10-playwright-rtm-coverage.md` (updated after `npm run test:e2e`).

## How tests map to RTM dimensions

| Dimension | What Playwright verifies |
|-----------|-------------------------|
| **UI** | Page/route exists; key heading or control visible (skipped if page not built) |
| **API** | REST call against `PLAYWRIGHT_API_URL` (default `http://127.0.0.1:5001/api/v1`) |
| **Validation** | Invalid body/params → 400 |
| **Permissions** | No token → 401; member vs admin → 403 where applicable |
| **Success** | Happy-path create/update/read |
| **Failure** | 404/409/400 on bad ids or invalid state |

## Executive summary

| Category | Count | Notes |
|----------|-------|--------|
| **Product + API ready; UI test passes or partial** | ~18 REQ | Login, register, dashboard, list pages, HR check-in, notifications |
| **API tested; UI skipped** | ~22 REQ | Sprints, Kanban, workflow, ticket detail, user CRUD forms, etc. |
| **Fully skipped (not implemented)** | 3 REQ | REQ-005 (2FA), REQ-030 (offer letters), REQ-041 (export), REQ-042 (client project request) |
| **Partial API; tests skip failure paths** | ~8 REQ | Attachments, email dispatch, audit read, overdue scheduler |

## Missing UI (Playwright skips)

| REQ | Feature | Route / page needed |
|-----|---------|---------------------|
| REQ-002 | Role management | `/settings/roles` or similar |
| REQ-003 | Forgot / reset password | `/forgot-password`, `/reset-password` |
| REQ-005 | 2FA settings | Security settings |
| REQ-006 | Audit log viewer | `/audit` |
| REQ-008 | Project members | `/projects/:id` |
| REQ-009 | Assign client | Project detail form |
| REQ-010 | Project dashboard | `/projects/:id/dashboard` |
| REQ-011 | Backlog board | `/projects/:id/backlog` |
| REQ-012–015 | Sprint UI, Kanban, burndown charts | Sprint pages |
| REQ-016–021 | Task create/detail, attachments | `/tasks/new`, `/tasks/:id` |
| REQ-022 | My Tasks dashboard | Dedicated view (not only table) |
| REQ-023–027 | Ticket create/detail, SLA, rating UI | `/tickets/new`, `/tickets/:id` |
| REQ-029 | Leave apply/approve | Forms on `/hr` |
| REQ-030 | Offer letters | HR documents |
| REQ-031 | Salary slips | `/hr/salary` |
| REQ-032 | Employee profile | `/users/:id/profile` |
| REQ-033 | Toast notifications | Global provider |
| REQ-035 | Notification email settings | Settings page |
| REQ-036 | Ticket chat panel | Embedded in ticket detail |
| REQ-041 | Reports export | `/reports` |
| REQ-042 | Client project request | Intake form |
| REQ-043–045 | Workflow tracker, approval queue | `/projects/:id/workflow` |

## Missing API (Playwright skips all dimensions)

| REQ | Missing endpoints |
|-----|-------------------|
| REQ-005 | `POST /auth/2fa/*` |
| REQ-006 | `GET /audit-logs` |
| REQ-030 | Offer letter generate/list |
| REQ-041 | `GET /reports/export` |
| REQ-042 | Client project request workflow |

## Partial API (tests run; some dimensions skipped)

| REQ | Implemented | Not covered by E2E |
|-----|-------------|-------------------|
| REQ-010 | Dashboard route | Real metrics (stub zeros) |
| REQ-011 | Backlog via `sprintId: null` | Dedicated backlog API |
| REQ-019 | `dueDate`, `isOverdue` filter | Scheduler + notifications |
| REQ-021 | Task comments | Task file upload |
| REQ-025 | Ticket comments | Ticket attachments |
| REQ-033 | In-app notifications | Socket `notification:*` events |
| REQ-035 | Preferences | Queued email send |
| REQ-045 | Workflow list API | Visual tracker UI |

## Missing validations (product gaps)

- Task/ticket **attachment** MIME/size rules (no upload routes)
- **2FA** token validation
- **Export** report parameters
- **Client project request** schema
- Stricter **due date vs start date** rules

## Missing security coverage in E2E

- **CSRF** middleware exists but is not mounted in `app.ts`
- **2FA** not implemented
- **Audit read** RBAC not testable without API
- File upload virus scanning / allowlist

## Backend Jest vs Playwright

| Layer | Tests | RTM |
|-------|-------|-----|
| Jest integration | 100 | API happy paths per module |
| Playwright RTM | 267 | API + UI + 6 dimensions per REQ |

Jest does **not** replace UI, permission matrix per page, or cross-browser checks.

## File index

```
tests/
  fixtures/index.ts          # api + admin session
  helpers/api.ts             # ApiClient
  helpers/ui.ts              # auth seed, registerViaUi
  helpers/bootstrap.ts       # project/sprint/task factories
  helpers/rtm-manifest.ts    # implementation flags
  reporters/rtm-coverage-reporter.ts
  rtm/req-001-006-*.spec.ts  … req-039-045-*.spec.ts
playwright.config.ts
```

## Run instructions

```bash
# Prerequisites: MongoDB, Redis, backend :5001, frontend :5173
cd /path/to/taskmanagerAi
npm install   # root — installs @playwright/test

# Run tests + print report paths (recommended)
npm run test:e2e:run-and-report

# Or run tests only:
npm run test:e2e

# If servers already running:
PLAYWRIGHT_SKIP_SERVERS=1 npm run test:e2e:run-and-report
```

## Reports generated after each run

| Report | Path | How to open |
|--------|------|-------------|
| **HTML (Playwright)** | `playwright-report/index.html` | `npm run test:e2e:report` |
| **RTM matrix** | `docs/10-playwright-rtm-coverage.md` | Open in editor |
| **JSON** | `test-results/playwright-report.json` | CI / tooling |
| **JUnit XML** | `test-results/junit.xml` | GitHub Actions, Jenkins |
| **Artifacts** | `test-results/` | Traces, screenshots on failure |

After a full run, open **`docs/10-playwright-rtm-coverage.md`** for pass/skip/fail per REQ dimension (✅ ⏭️ ❌).
