# Implementation Plan — `docs/requirement.md` vs Codebase

**Source:** `docs/requirement.md` v1.4  
**Date:** 2026-06-03  
**Status:** Phase 1–2 implemented (2026-06-03). Phase 3 pending.

## Gap summary

| Domain | Backend | Frontend | Priority |
|--------|---------|----------|----------|
| User & Role Mgmt | ~90% | ~60% (create/detail/roles added) | P1 |
| Auth (reset, 2FA) | Reset API ✓, 2FA ✗ | Login/register only | P1 |
| Audit logs | Write ✓, read ✗ | ✗ | P1 |
| Projects | ~75% (no backlog/members PUT) | List/create only | P1 |
| Sprints | API ✓ | ✗ | P1 |
| Tasks | ~80% (no history/time API) | List only | P1 |
| Tickets | ~90% | List only | P1 |
| HR | Attendance/leaves/salary ✓; offer/docs ✗ | Check-in only | P2 |
| Notifications | REST ✓; no socket/toast | List only | P2 |
| Chat | API ✓ | Basic page | P2 |
| Analytics | API ✓ | Dashboard partial | P2 |
| Workflow | API ✓ | ✗ | P2 |
| Files/attachments | ✗ | ✗ | P3 |
| Settings | ✗ | ✗ | P2 |

## Execution phases

### Phase 1 — Backend APIs (this sprint) ✅ target
- [x] Audit read: `GET /audit-logs`, `GET /audit-logs/:id`, `GET /audit-logs/resource/:type/:id`
- [x] Projects: `GET /projects/:id/backlog`, `GET /projects/:id/members`, `PUT /projects/:id/members/:userId`
- [x] Project dashboard real metrics (tasks, tickets, progress)
- [x] Tasks: `GET /projects/:id/history` via task routes — `GET/POST /tasks/:id/history`, `GET/POST /tasks/:id/time-logs`
- [x] Settings: `GET/PUT /settings/organization`, `GET /settings/organization/public`

### Phase 2 — Core frontend (this sprint) ✅ target
- [x] Forgot / reset password pages
- [x] Project detail (dashboard, members, backlog, workflow link)
- [x] Task create + detail pages
- [x] Ticket create + detail pages
- [x] HR leave request form
- [x] Toast notification provider (in-app)
- [x] Routes + sidebar updates

### Phase 3 — Next sprint
- Offer letters + documents (HR)
- File upload module (attachments)
- Sprint Kanban board UI
- Workflow visual tracker
- 2FA, export reports, client project request
- Socket real-time notifications
- Overdue job + email workers

## Verification

```bash
cd backend && npm test
cd frontend && npm run build
PLAYWRIGHT_SKIP_SERVERS=1 npm run test:e2e
```
