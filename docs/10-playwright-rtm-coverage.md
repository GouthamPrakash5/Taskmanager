# Playwright RTM — Missing Test Coverage Report

Generated: 2026-06-03T10:42:12.479Z

Playwright run: **failed**

## Matrix (REQ × dimension)

| REQ | UI | API | Validation | Permissions | Success | Failure |
|-----|----|----|------------|-------------|---------|---------|
| REQ-001 | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| REQ-002 | ⏭️ | ✅ | ✅ | ✅ | ❌ | ❌ |
| REQ-003 | ⏭️ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-004 | ✅ | ✅ | — | — | ✅ | ❌ |
| REQ-005 | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ |
| REQ-006 | ⏭️ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-007 | ✅ | — | ✅ | ✅ | ✅ | ✅ |
| REQ-008 | ⏭️ | — | ✅ | ✅ | ❌ | ✅ |
| REQ-009 | ⏭️ | ✅ | ❌ | ✅ | ✅ | ✅ |
| REQ-010 | ⏭️ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-011 | ⏭️ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-012 | ⏭️ | — | ✅ | ❌ | ✅ | — |
| REQ-013 | ⏭️ | — | — | ❌ | — | — |
| REQ-014 | ⏭️ | — | ✅ | ❌ | — | — |
| REQ-015 | ⏭️ | — | ✅ | ❌ | — | — |
| REQ-016 | ⏭️ | — | — | ❌ | — | — |
| REQ-017 | — | — | ✅ | ❌ | — | — |
| REQ-018 | ⏭️ | — | — | ❌ | — | — |
| REQ-019 | ⏭️ | — | — | ❌ | — | ✅ |
| REQ-020 | ⏭️ | — | — | ❌ | — | — |
| REQ-021 | ⏭️ | ✅ | — | ❌ | — | ✅ |
| REQ-022 | — | — | ✅ | ❌ | — | — |
| REQ-023 | — | — | — | ❌ | — | — |
| REQ-024 | ⏭️ | — | — | ❌ | — | — |
| REQ-025 | ⏭️ | ✅ | — | ❌ | — | ✅ |
| REQ-026 | ⏭️ | — | ✅ | ❌ | — | — |
| REQ-027 | ⏭️ | — | — | ❌ | — | — |
| REQ-028 | — | — | — | ❌ | — | — |
| REQ-029 | ✅ | — | — | ❌ | — | — |
| REQ-030 | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ |
| REQ-031 | ⏭️ | — | — | ❌ | — | — |
| REQ-032 | ⏭️ | — | — | ❌ | — | — |
| REQ-033 | ⏭️ | — | — | ❌ | — | ✅ |
| REQ-034 | — | — | — | ❌ | ✅ | ✅ |
| REQ-035 | ⏭️ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-036 | ⏭️ | ✅ | ✅ | ✅ | ❌ | ❌ |
| REQ-037 | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-038 | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-039 | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| REQ-040 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-041 | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ |
| REQ-042 | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ | ⏭️ |
| REQ-043 | ⏭️ | ✅ | ✅ | ✅ | ✅ | ✅ |
| REQ-044 | ⏭️ | ✅ | ✅ | ✅ | ✅ | ❌ |
| REQ-045 | ⏭️ | — | ✅ | ❌ | — | — |

## Summary

- **Passed:** 96
- **Skipped (not implemented / N/A):** 52
- **Failed:** 37
- **Not run / missing annotation:** 85

Legend: ✅ executed & passed · ⏭️ skipped (feature gap) · ❌ failed · — no test

## How to run

```bash
# Terminal 1–2: backend :5001 + frontend :5173 (or let Playwright start them)
npm run test:e2e
```

Env: `PLAYWRIGHT_API_URL`, `PLAYWRIGHT_BASE_URL`, `PLAYWRIGHT_SKIP_SERVERS=1`

## Gaps (skipped tests = missing product features)

- **REQ-002** Role Assignment & RBAC: ui
- **REQ-003** Login, Logout, Password Reset: ui — Forgot/reset UI missing
- **REQ-005** Two-Factor Authentication: ui, api, validation, permissions, success, failure
- **REQ-006** Audit Logging: ui — Write-only audit; no read API
- **REQ-008** Assign Team Members & Leads: ui
- **REQ-009** Client Project Linking: ui
- **REQ-010** Project Status & Progress Tracking: ui
- **REQ-011** Project Backlog: ui
- **REQ-012** Create Sprint: ui
- **REQ-013** Move Tasks Between Backlog & Sprint: ui
- **REQ-014** Sprint Board (Kanban): ui
- **REQ-015** Burndown & Progress Metrics: ui
- **REQ-016** Create Task with Mandatory Fields: ui
- **REQ-018** Task Assignment & Reassignment: ui
- **REQ-019** Due Date Validation & Overdue Alerts: ui
- **REQ-020** Task Status Workflow: ui
- **REQ-021** Comments & Attachments: ui — Comments only
- **REQ-024** Ticket Assignment: ui
- **REQ-025** Ticket Comments & Attachments: ui
- **REQ-026** SLA Tracking: ui
- **REQ-027** Customer Satisfaction Rating: ui
- **REQ-030** Offer Letter Generation: ui, api, validation, permissions, success, failure
- **REQ-031** Salary Slip Generation: ui
- **REQ-032** Employee Profile Management: ui
- **REQ-033** Real-time Toast Notifications: ui
- **REQ-035** Email Notifications: ui
- **REQ-036** Ticket-linked Chat: ui
- **REQ-041** Export Reports (PDF/Excel): ui, api, validation, permissions, success, failure
- **REQ-042** Client Project Request & Approval: ui, api, validation, permissions, success, failure
- **REQ-043** Stage-Based Workflow: ui
- **REQ-044** Stage Approvals & Rejections: ui
- **REQ-045** Visual Workflow Tracker: ui