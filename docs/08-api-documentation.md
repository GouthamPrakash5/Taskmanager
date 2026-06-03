# API Endpoint Documentation

**Base URL**: `https://api.yourdomain.com/api/v1`  
**Authentication**: Bearer JWT in `Authorization` header  
**Content-Type**: `application/json` (unless file upload)

---

## Response Envelope

### Success
```json
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 },
  "message": "Optional success message"
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "field": "email", "message": "Invalid email format" }]
  }
}
```

### HTTP Status Codes
| Code | Usage |
|------|-------|
| 200 | Success |
| 201 | Created |
| 204 | No Content (delete) |
| 400 | Validation error |
| 401 | Unauthorized |
| 403 | Forbidden (RBAC) |
| 404 | Not found |
| 409 | Conflict (duplicate) |
| 429 | Rate limited |
| 500 | Internal error |

---

## 1. Authentication Module

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Register organization + admin user |
| POST | `/auth/login` | Public | Login, returns tokens |
| POST | `/auth/logout` | Required | Logout, revoke refresh token |
| POST | `/auth/refresh` | Cookie | Refresh access token |
| POST | `/auth/forgot-password` | Public | Send reset email |
| POST | `/auth/reset-password` | Public | Reset with token |
| POST | `/auth/verify-email` | Public | Verify email token |
| POST | `/auth/resend-verification` | Required | Resend verification email |
| POST | `/auth/change-password` | Required | Change password |
| GET | `/auth/me` | Required | Current user profile + permissions |
| GET | `/auth/sessions` | Required | List active sessions |
| DELETE | `/auth/sessions/:sessionId` | Required | Revoke specific session |
| DELETE | `/auth/sessions` | Required | Revoke all sessions |

### POST `/auth/register`
```json
// Request
{
  "organizationName": "Acme Corp",
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@acme.com",
  "password": "SecurePass123!"
}

// Response 201
{
  "success": true,
  "data": {
    "user": { "id", "email", "firstName", "lastName", "role" },
    "organization": { "id", "name", "slug" },
    "accessToken": "...",
    "expiresIn": 900
  }
}
```

### POST `/auth/login`
```json
// Request
{ "email": "john@acme.com", "password": "SecurePass123!", "deviceId": "optional" }

// Response 200 — refreshToken set as httpOnly cookie
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "expiresIn": 900,
    "user": { "id", "email", "firstName", "lastName", "roleSlug", "permissions" }
  }
}
```

---

## 2. RBAC Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/roles` | `users:read` | List roles |
| GET | `/roles/:id` | `users:read` | Get role details |
| POST | `/roles` | `users:assign_role` | Create custom role |
| PUT | `/roles/:id` | `users:assign_role` | Update role permissions |
| DELETE | `/roles/:id` | `users:assign_role` | Delete custom role |
| GET | `/permissions` | `users:read` | List all permissions |

---

## 3. User Management Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/users` | `users:read` | List users (paginated, filterable) |
| GET | `/users/:id` | `users:read` | Get user by ID |
| POST | `/users` | `users:create` | Create user |
| PUT | `/users/:id` | `users:update` | Update user |
| PATCH | `/users/:id/disable` | `users:disable` | Enable/disable user |
| DELETE | `/users/:id` | `users:delete` | Soft delete user |
| PUT | `/users/:id/role` | `users:assign_role` | Assign role |
| GET | `/users/:id/profile` | `users:read` | Employee profile |
| PUT | `/users/:id/profile` | `users:update` | Update employee profile |
| POST | `/users/:id/avatar` | `users:update:own` | Upload avatar |

### GET `/users` Query Params
```
?page=1&limit=20&search=john&role=developer&departmentId=xxx&teamId=xxx&isActive=true
```

### POST `/users`
```json
{
  "email": "jane@acme.com",
  "firstName": "Jane",
  "lastName": "Smith",
  "roleId": "role_object_id",
  "departmentId": "dept_id",
  "teamId": "team_id",
  "managerId": "manager_user_id",
  "phone": "+1234567890",
  "sendWelcomeEmail": true
}
```

---

## 4. Organization Module

### Departments

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/departments` | `teams:read` | List departments |
| GET | `/departments/:id` | `teams:read` | Get department |
| POST | `/departments` | `departments:manage` | Create department |
| PUT | `/departments/:id` | `departments:manage` | Update department |
| DELETE | `/departments/:id` | `departments:manage` | Soft delete |

### Teams

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/teams` | `teams:read` | List teams |
| GET | `/teams/:id` | `teams:read` | Get team with members |
| POST | `/teams` | `teams:manage` | Create team |
| PUT | `/teams/:id` | `teams:manage` | Update team |
| DELETE | `/teams/:id` | `teams:manage` | Soft delete |
| POST | `/teams/:id/members` | `teams:manage` | Add members |
| DELETE | `/teams/:id/members/:userId` | `teams:manage` | Remove member |

---

## 5. Project Management Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/projects` | `projects:read:all` | List projects |
| GET | `/projects/my` | `projects:read:assigned` | My assigned projects |
| GET | `/projects/:id` | `projects:read:assigned` | Project detail |
| POST | `/projects` | `projects:create` | Create project |
| PUT | `/projects/:id` | `projects:update` | Update project |
| DELETE | `/projects/:id` | `projects:delete` | Soft delete |
| GET | `/projects/:id/dashboard` | `projects:read:assigned` | Project dashboard metrics |
| GET | `/projects/:id/backlog` | `projects:read:assigned` | Backlog tasks (no sprint) |
| GET | `/projects/:id/members` | `projects:read:assigned` | Project members |
| POST | `/projects/:id/members` | `projects:assign_members` | Add member |
| PUT | `/projects/:id/members/:userId` | `projects:assign_members` | Update member role |
| DELETE | `/projects/:id/members/:userId` | `projects:assign_members` | Remove member |

### POST `/projects`
```json
{
  "name": "E-Commerce Platform",
  "description": "Build new e-commerce platform",
  "clientId": "user_id",
  "teamLeadId": "user_id",
  "startDate": "2026-01-15",
  "endDate": "2026-06-30",
  "status": "planned",
  "memberIds": ["user_id_1", "user_id_2"]
}
```

---

## 6. Sprint Management Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/projects/:projectId/sprints` | `sprints:read` | List sprints |
| GET | `/sprints/:id` | `sprints:read` | Sprint detail |
| POST | `/projects/:projectId/sprints` | `sprints:create` | Create sprint |
| PUT | `/sprints/:id` | `sprints:update` | Update sprint |
| POST | `/sprints/:id/activate` | `sprints:close` | Activate sprint (deactivates current) |
| POST | `/sprints/:id/close` | `sprints:close` | Close sprint |
| GET | `/sprints/:id/board` | `sprints:read` | Sprint board (tasks by status) |
| GET | `/sprints/:id/burndown` | `sprints:read` | Burndown chart data |
| GET | `/sprints/:id/metrics` | `sprints:read` | Sprint metrics |

### POST `/sprints/:id/activate`
Activates sprint. **Business rule**: Only one active sprint per project. Returns 409 if another sprint is active.

### GET `/sprints/:id/burndown` Response
```json
{
  "success": true,
  "data": {
    "sprintId": "...",
    "idealLine": [{ "date": "2026-01-15", "remaining": 40 }],
    "actualLine": [{ "date": "2026-01-15", "remaining": 40 }],
    "totalPoints": 40,
    "completedPoints": 15
  }
}
```

---

## 7. Task Management Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/tasks` | `tasks:read:all` | List tasks (filterable) |
| GET | `/tasks/my` | `tasks:read:assigned` | My assigned tasks |
| GET | `/tasks/:id` | `tasks:read:assigned` | Task detail |
| POST | `/tasks` | `tasks:create` | Create task |
| PUT | `/tasks/:id` | `tasks:update` | Update task |
| PATCH | `/tasks/:id/status` | `tasks:update:assigned` | Update status (Kanban) |
| PATCH | `/tasks/:id/move` | `tasks:update:assigned` | Move task (status + position) |
| DELETE | `/tasks/:id` | `tasks:delete` | Soft delete |
| POST | `/tasks/:id/assign` | `tasks:assign` | Assign task |
| GET | `/tasks/:id/subtasks` | `tasks:read:assigned` | List subtasks |
| POST | `/tasks/:id/subtasks` | `tasks:update:assigned` | Create subtask |
| PUT | `/subtasks/:id` | `tasks:update:assigned` | Update subtask |
| DELETE | `/subtasks/:id` | `tasks:update:assigned` | Delete subtask |
| GET | `/tasks/:id/comments` | `tasks:read:assigned` | List comments |
| POST | `/tasks/:id/comments` | `tasks:comment` | Add comment |
| GET | `/tasks/:id/history` | `tasks:read:assigned` | Activity history |
| POST | `/tasks/:id/time-logs` | `tasks:time_log` | Log time |
| GET | `/tasks/:id/time-logs` | `tasks:read:assigned` | List time logs |
| POST | `/tasks/:id/attachments` | `tasks:update:assigned` | Upload attachment |
| DELETE | `/tasks/:id/attachments/:attachmentId` | `tasks:update:assigned` | Remove attachment |
| POST | `/tasks/:id/related` | `tasks:update` | Link related task |
| DELETE | `/tasks/:id/related/:relatedId` | `tasks:update` | Unlink related task |

### GET `/tasks` Query Params
```
?projectId=xxx&sprintId=xxx&assigneeId=xxx&status=todo,in_progress&priority=high
&dueBefore=2026-06-01&isOverdue=true&search=login&page=1&limit=50&sort=-dueDate
```

### POST `/tasks`
```json
{
  "title": "Implement user authentication",
  "description": "JWT-based auth with refresh tokens",
  "acceptanceCriteria": ["Login works", "Refresh token rotation"],
  "projectId": "project_id",
  "sprintId": "sprint_id",
  "assigneeId": "user_id",
  "priority": "high",
  "startDate": "2026-01-20",
  "dueDate": "2026-01-27",
  "estimateHours": 16,
  "storyPoints": 5,
  "tags": ["backend", "auth"]
}
```

### PATCH `/tasks/:id/move` (Kanban)
```json
{
  "status": "in_progress",
  "position": 2,
  "sprintId": "sprint_id"
}
```

---

## 8. Ticketing Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/tickets` | `tickets:read:all` | List tickets |
| GET | `/tickets/my` | `tickets:read:own` | My tickets (client) |
| GET | `/tickets/:id` | `tickets:read:project` | Ticket detail |
| POST | `/tickets` | `tickets:create` | Raise ticket |
| PUT | `/tickets/:id` | `tickets:update` | Update ticket |
| PATCH | `/tickets/:id/status` | `tickets:update` | Update status |
| POST | `/tickets/:id/assign` | `tickets:assign` | Assign ticket |
| POST | `/tickets/:id/close` | `tickets:close` | Close/resolve ticket |
| POST | `/tickets/:id/reopen` | `tickets:update` | Reopen ticket |
| GET | `/tickets/:id/comments` | `tickets:read:project` | List comments |
| POST | `/tickets/:id/comments` | `tickets:create` | Add comment/reply |
| POST | `/tickets/:id/internal-notes` | `tickets:internal_notes` | Add internal note |
| GET | `/tickets/:id/followers` | `tickets:read:project` | List followers |
| POST | `/tickets/:id/followers` | `tickets:read:project` | Follow ticket |
| DELETE | `/tickets/:id/followers/:userId` | `tickets:read:project` | Unfollow |
| POST | `/tickets/:id/rate` | `tickets:read:own` | Satisfaction rating (client) |
| POST | `/tickets/:id/attachments` | `tickets:create` | Upload attachment |
| GET | `/tickets/:id/sla` | `tickets:read:project` | SLA status |

### POST `/tickets`
```json
{
  "title": "Login page not loading",
  "description": "Getting 500 error on login",
  "category": "bug",
  "priority": "high",
  "projectId": "project_id"
}
```

---

## 9. HR Module

### Attendance

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| POST | `/attendance/check-in` | `attendance:checkin` | Check in |
| POST | `/attendance/check-out` | `attendance:checkin` | Check out |
| GET | `/attendance/today` | `attendance:read:own` | Today's record |
| GET | `/attendance/my` | `attendance:read:own` | My attendance history |
| GET | `/attendance` | `attendance:read:all` | All attendance (HR/admin) |
| GET | `/attendance/report` | `attendance:report` | Attendance report |
| PUT | `/attendance/:id` | `attendance:manage` | Manual correction |

### Leaves

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/leaves` | `leaves:read:all` | All leave requests |
| GET | `/leaves/my` | `leaves:read:own` | My leaves |
| GET | `/leaves/pending` | `leaves:approve` | Pending approvals |
| GET | `/leaves/:id` | `leaves:read:own` | Leave detail |
| POST | `/leaves` | `leaves:create` | Request leave |
| POST | `/leaves/:id/approve` | `leaves:approve` | Approve leave |
| POST | `/leaves/:id/reject` | `leaves:approve` | Reject leave |
| POST | `/leaves/:id/cancel` | `leaves:create` | Cancel own leave |
| GET | `/leaves/balance` | `leaves:read:own` | Leave balance |

### Salary

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/salary/components` | `salary:read:all` | All salary structures |
| GET | `/salary/components/:userId` | `salary:read:all` | User salary structure |
| POST | `/salary/components` | `salary:read:all` | Set salary components |
| GET | `/salary/slips/my` | `salary:read:own` | My salary slips |
| GET | `/salary/slips` | `salary:read:all` | All salary slips |
| GET | `/salary/slips/:id` | `salary:read:own` | Slip detail |
| GET | `/salary/slips/:id/download` | `salary:read:own` | Download PDF (pre-signed URL) |
| POST | `/salary/slips/generate` | `salary:generate` | Generate slips (batch) |
| POST | `/salary/slips/generate/:userId` | `salary:generate` | Generate single slip |

### Offer Letters

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/offer-letters` | `offer_letters:manage` | List offer letters |
| GET | `/offer-letters/:id` | `offer_letters:manage` | Detail |
| POST | `/offer-letters` | `offer_letters:manage` | Create offer letter |
| PUT | `/offer-letters/:id` | `offer_letters:manage` | Update draft |
| POST | `/offer-letters/:id/send` | `offer_letters:manage` | Send via email |
| GET | `/offer-letters/:id/download` | `offer_letters:manage` | Download PDF |

### Documents

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/documents/my` | `documents:read:own` | My documents |
| GET | `/documents/user/:userId` | `documents:manage` | User documents (HR) |
| POST | `/documents` | `documents:manage` | Upload document |
| GET | `/documents/:id/download` | `documents:read:own` | Download |
| PATCH | `/documents/:id/archive` | `documents:manage` | Archive document |
| DELETE | `/documents/:id` | `documents:manage` | Soft delete |

---

## 10. Chat Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/chat/rooms` | `chat:direct` | My chat rooms |
| GET | `/chat/rooms/:id` | `chat:direct` | Room detail |
| POST | `/chat/rooms/direct` | `chat:direct` | Create/get DM room |
| POST | `/chat/rooms/team/:teamId` | `chat:team` | Get team chat room |
| POST | `/chat/rooms/project/:projectId` | `chat:project` | Get project chat room |
| POST | `/chat/rooms/ticket/:ticketId` | `chat:ticket` | Get ticket chat room |
| GET | `/chat/rooms/:id/messages` | `chat:direct` | Message history (cursor paginated) |
| POST | `/chat/rooms/:id/messages` | `chat:direct` | Send message (REST fallback) |
| PATCH | `/chat/messages/:id/read` | `chat:direct` | Mark read |
| GET | `/chat/search` | `chat:direct` | Search messages |
| POST | `/chat/upload` | `chat:direct` | Get pre-signed upload URL |

### GET `/chat/rooms/:id/messages` Query
```
?cursor=message_id&limit=50&direction=before
```

---

## 11. Notifications Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/notifications` | `notifications:read` | List notifications |
| GET | `/notifications/unread-count` | `notifications:read` | Unread count |
| PATCH | `/notifications/:id/read` | `notifications:read` | Mark read |
| PATCH | `/notifications/read-all` | `notifications:read` | Mark all read |
| DELETE | `/notifications/:id` | `notifications:read` | Dismiss |
| GET | `/notifications/preferences` | `notifications:read` | Get preferences |
| PUT | `/notifications/preferences` | `notifications:read` | Update preferences |

---

## 12. Analytics Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/analytics/admin` | `analytics:admin` | Admin dashboard |
| GET | `/analytics/hr` | `analytics:hr` | HR dashboard |
| GET | `/analytics/team-lead` | `analytics:team_lead` | Team lead dashboard |
| GET | `/analytics/member` | `analytics:member` | Member dashboard |
| GET | `/analytics/client` | `analytics:client` | Client dashboard |
| GET | `/analytics/projects/:id` | `projects:read:assigned` | Project analytics |
| GET | `/analytics/tasks` | `tasks:read:all` | Task analytics |
| GET | `/analytics/tickets` | `tickets:read:all` | Ticket analytics |
| GET | `/analytics/attendance` | `attendance:report` | Attendance analytics |
| GET | `/analytics/workload` | `analytics:team_lead` | Team workload |

### GET `/analytics/admin` Response
```json
{
  "success": true,
  "data": {
    "kpis": {
      "totalUsers": 150,
      "activeProjects": 12,
      "openTasks": 340,
      "openTickets": 45,
      "attendanceRate": 94.5
    },
    "charts": {
      "projectStatus": [{ "status": "active", "count": 8 }],
      "taskCompletionTrend": [{ "date": "2026-05-01", "completed": 25 }],
      "ticketByPriority": [{ "priority": "high", "count": 10 }]
    }
  }
}
```

---

## 13. Workflow Engine Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/projects/:projectId/workflow` | `workflow:read` | All workflow stages |
| GET | `/workflow/stages/:id` | `workflow:read` | Stage detail |
| POST | `/projects/:projectId/workflow/init` | `projects:update` | Initialize workflow |
| PATCH | `/workflow/stages/:id/start` | `workflow:submit` | Start stage |
| POST | `/workflow/stages/:id/submit` | `workflow:submit` | Submit for approval |
| POST | `/workflow/stages/:id/approve` | `workflow:approve` | Approve stage |
| POST | `/workflow/stages/:id/reject` | `workflow:approve` | Reject stage |
| POST | `/workflow/stages/:id/rework` | `workflow:approve` | Send back for rework |
| GET | `/workflow/stages/:id/approvals` | `workflow:read` | Approval history |
| POST | `/workflow/stages/:id/approve/client` | `workflow:approve:client` | Client approval |

### Workflow Stages (Fixed Order)
1. `intake` — Intake Approval
2. `uiux_design` — UI/UX Design
3. `design_approval` — Design Approval
4. `development` — Development
5. `testing` — Testing
6. `final_approval` — Final Approval
7. `release` — Release

---

## 14. Audit Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/audit-logs` | `audit:read` | List audit logs |
| GET | `/audit-logs/:id` | `audit:read` | Audit log detail |
| GET | `/audit-logs/resource/:type/:id` | `audit:read` | Logs for specific resource |

### GET `/audit-logs` Query
```
?actorId=xxx&resource=tasks&action=UPDATE&from=2026-01-01&to=2026-06-01&page=1&limit=50
```

---

## 15. File Upload Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| POST | `/files/presigned-url` | Required | Get S3 pre-signed upload URL |
| POST | `/files/confirm` | Required | Confirm upload completion |

### POST `/files/presigned-url`
```json
// Request
{
  "fileName": "document.pdf",
  "mimeType": "application/pdf",
  "size": 1048576,
  "context": "task_attachment",
  "referenceId": "task_id"
}

// Response
{
  "success": true,
  "data": {
    "uploadUrl": "https://s3.amazonaws.com/...",
    "fileKey": "org_id/tasks/task_id/uuid.pdf",
    "expiresIn": 3600
  }
}
```

---

## 16. Settings Module

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/settings/organization` | `settings:manage` | Org settings |
| PUT | `/settings/organization` | `settings:manage` | Update org settings |
| GET | `/settings/organization/public` | Required | Public org info (name, logo) |

---

## 17. Health & System

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | Public | Liveness check |
| GET | `/ready` | Public | Readiness (DB + Redis) |
| GET | `/api-docs` | Admin | Swagger UI |

---

## Rate Limits

| Route Group | Limit |
|-------------|-------|
| Global | 100 req/min per IP |
| `/auth/login` | 5 req/15min per IP |
| `/auth/register` | 3 req/hour per IP |
| `/auth/forgot-password` | 3 req/hour per email |
| File uploads | 20 req/hour per user |
| API (authenticated) | 300 req/min per user |

---

## Webhook Events (Future)

Reserved for Phase 2 integrations:
- `project.created`, `task.completed`, `ticket.resolved`, `leave.approved`

---

## Swagger / OpenAPI

Full OpenAPI 3.0 spec auto-generated from JSDoc annotations in route files.

Access: `GET /api-docs` (Admin only in production)

Spec file: `backend/src/config/swagger.ts` + per-module swagger definitions.

---

*Document Version: 1.0 — Total Endpoints: ~120+*
