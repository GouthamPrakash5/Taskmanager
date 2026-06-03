# RBAC Permission Matrix

## Role Hierarchy

```mermaid
flowchart TD
    ADMIN[Admin]
    HR[HR]
    TL[Team Lead]
    TM[Team Member]
    UX[UI/UX Designer]
    DEV[Developer]
    TEST[Tester]
    CLIENT[Client]

    ADMIN --> HR
    ADMIN --> TL
    TL --> TM
    TL --> UX
    TL --> DEV
    TL --> TEST
    ADMIN --> CLIENT
```

**Inheritance Model**: Roles do NOT inherit permissions automatically. Each role has an explicit permission set. Admin receives all permissions. Other roles receive curated subsets.

---

## Permission Naming Convention

```
{module}:{action}
{module}:{action}:{scope}

Examples:
  tasks:create
  tasks:read:own
  tasks:read:team
  tasks:read:all
  hr:salary:generate
  workflow:approve:client
```

---

## Complete Permission Catalog

| Module | Permission Slug | Description |
|--------|----------------|-------------|
| **Auth** | `auth:sessions:manage` | View/revoke own sessions |
| **Auth** | `auth:sessions:manage_all` | Revoke any user session |
| **Users** | `users:create` | Create users |
| **Users** | `users:read` | View user list |
| **Users** | `users:read:own` | View own profile |
| **Users** | `users:update` | Edit any user |
| **Users** | `users:update:own` | Edit own profile |
| **Users** | `users:disable` | Disable/enable users |
| **Users** | `users:delete` | Soft delete users |
| **Users** | `users:assign_role` | Change user roles |
| **Org** | `departments:manage` | CRUD departments |
| **Org** | `teams:manage` | CRUD teams |
| **Org** | `teams:read` | View teams |
| **Projects** | `projects:create` | Create projects |
| **Projects** | `projects:read:all` | View all projects |
| **Projects** | `projects:read:assigned` | View assigned projects |
| **Projects** | `projects:update` | Edit projects |
| **Projects** | `projects:delete` | Delete projects |
| **Projects** | `projects:assign_members` | Manage project members |
| **Sprints** | `sprints:create` | Create sprints |
| **Sprints** | `sprints:read` | View sprints |
| **Sprints** | `sprints:update` | Edit sprints |
| **Sprints** | `sprints:close` | Close/active sprint |
| **Tasks** | `tasks:create` | Create tasks |
| **Tasks** | `tasks:read:all` | View all tasks |
| **Tasks** | `tasks:read:assigned` | View assigned tasks |
| **Tasks** | `tasks:update` | Update any task |
| **Tasks** | `tasks:update:assigned` | Update assigned tasks |
| **Tasks** | `tasks:delete` | Delete tasks |
| **Tasks** | `tasks:assign` | Assign/reassign tasks |
| **Tasks** | `tasks:comment` | Add comments |
| **Tasks** | `tasks:time_log` | Log time |
| **Tickets** | `tickets:create` | Raise tickets |
| **Tickets** | `tickets:read:all` | View all tickets |
| **Tickets** | `tickets:read:own` | View own tickets |
| **Tickets** | `tickets:read:project` | View project tickets |
| **Tickets** | `tickets:update` | Update tickets |
| **Tickets** | `tickets:assign` | Assign tickets |
| **Tickets** | `tickets:internal_notes` | Add internal notes |
| **Tickets** | `tickets:close` | Close/resolve tickets |
| **HR** | `attendance:checkin` | Check in/out self |
| **HR** | `attendance:read:own` | View own attendance |
| **HR** | `attendance:read:all` | View all attendance |
| **HR** | `attendance:manage` | Edit attendance records |
| **HR** | `attendance:report` | Generate reports |
| **HR** | `leaves:create` | Request leave |
| **HR** | `leaves:read:own` | View own leaves |
| **HR** | `leaves:read:team` | View team leaves |
| **HR** | `leaves:read:all` | View all leaves |
| **HR** | `leaves:approve` | Approve/reject leaves |
| **HR** | `salary:read:own` | View own salary slips |
| **HR** | `salary:generate` | Generate salary slips |
| **HR** | `salary:read:all` | View all salary data |
| **HR** | `offer_letters:manage` | Create/send offer letters |
| **HR** | `documents:read:own` | View own documents |
| **HR** | `documents:manage` | Upload/manage employee docs |
| **Chat** | `chat:direct` | Direct messages |
| **Chat** | `chat:team` | Team chat rooms |
| **Chat** | `chat:project` | Project chat |
| **Chat** | `chat:ticket` | Ticket chat |
| **Notifications** | `notifications:read` | View notifications |
| **Analytics** | `analytics:admin` | Admin dashboard |
| **Analytics** | `analytics:hr` | HR dashboard |
| **Analytics** | `analytics:team_lead` | Team lead dashboard |
| **Analytics** | `analytics:member` | Member dashboard |
| **Analytics** | `analytics:client` | Client dashboard |
| **Workflow** | `workflow:read` | View workflow stages |
| **Workflow** | `workflow:submit` | Submit stage for approval |
| **Workflow** | `workflow:approve` | Approve/reject stages |
| **Workflow** | `workflow:approve:client` | Client-side approval |
| **Audit** | `audit:read` | View audit logs |
| **Settings** | `settings:manage` | Organization settings |

---

## Role × Permission Matrix

Legend: ✅ Full | 🔶 Scoped | ❌ Denied

| Permission | Admin | HR | Team Lead | Team Member | UI/UX | Developer | Tester | Client |
|------------|:-----:|:--:|:---------:|:-----------:|:-----:|:---------:|:------:|:------:|
| **users:create** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **users:read** | ✅ | ✅ | 🔶 team | 🔶 team | 🔶 team | 🔶 team | 🔶 team | ❌ |
| **users:update** | ✅ | 🔶 non-admin | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **users:disable** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **users:assign_role** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **departments:manage** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **teams:manage** | ✅ | ✅ | 🔶 own team | ❌ | ❌ | ❌ | ❌ | ❌ |
| **teams:read** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **projects:create** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **projects:read:all** | ✅ | ✅ | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 assigned |
| **projects:update** | ✅ | ❌ | 🔶 lead projects | ❌ | ❌ | ❌ | ❌ | ❌ |
| **projects:assign_members** | ✅ | ❌ | 🔶 lead projects | ❌ | ❌ | ❌ | ❌ | ❌ |
| **sprints:create** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **sprints:close** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **tasks:create** | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **tasks:read:all** | ✅ | ❌ | 🔶 project | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 assigned | ❌ |
| **tasks:update** | ✅ | ❌ | ✅ | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 assigned | ❌ |
| **tasks:assign** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **tasks:delete** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **tickets:create** | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **tickets:read:all** | ✅ | ❌ | 🔶 project | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 own |
| **tickets:assign** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **tickets:internal_notes** | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **tickets:close** | ✅ | ❌ | ✅ | 🔶 assigned | 🔶 assigned | 🔶 assigned | 🔶 assigned | ❌ |
| **attendance:checkin** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **attendance:read:all** | ✅ | ✅ | 🔶 team | ❌ | ❌ | ❌ | ❌ | ❌ |
| **attendance:manage** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **leaves:create** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **leaves:approve** | ✅ | ✅ | 🔶 team | ❌ | ❌ | ❌ | ❌ | ❌ |
| **salary:read:own** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **salary:generate** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **salary:read:all** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **offer_letters:manage** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **documents:manage** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **documents:read:own** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **chat:direct** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **chat:team** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **chat:project** | ✅ | ❌ | ✅ | 🔶 member | 🔶 member | 🔶 member | 🔶 member | 🔶 client |
| **chat:ticket** | ✅ | ❌ | ✅ | 🔶 involved | 🔶 involved | 🔶 involved | 🔶 involved | 🔶 own |
| **analytics:admin** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **analytics:hr** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **analytics:team_lead** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **analytics:member** | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **analytics:client** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **workflow:submit** | ✅ | ❌ | ✅ | 🔶 assigned stage | 🔶 uiux stage | 🔶 dev stage | 🔶 test stage | ❌ |
| **workflow:approve** | ✅ | ❌ | ✅ | ❌ | 🔶 design | ❌ | 🔶 testing | ❌ |
| **workflow:approve:client** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **audit:read** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **settings:manage** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

---

## Scoped Access Rules (Service Layer)

Permissions marked 🔶 are enforced with additional context checks:

| Scope | Rule |
|-------|------|
| `projects:read:assigned` | User is in `projectMembers` OR is `teamLeadId` OR is `clientId` |
| `tasks:read:assigned` | User is assignee, reporter, or project member |
| `tasks:update:assigned` | User is assignee OR team lead of project |
| `tickets:read:own` | Client role: reporterId === userId |
| `attendance:read:team` | Team lead: users where managerId === userId OR same teamId |
| `leaves:approve` | Team lead approves team; HR approves all |
| `workflow:submit` | User is assignee on current workflow stage |
| `workflow:approve:client` | User is project's assigned client |

---

## RBAC Middleware Implementation

```typescript
// Usage in routes
router.post('/tasks',
  authenticate,
  requirePermission('tasks:create'),
  validate(createTaskSchema),
  taskController.create
);

// Scoped permission check in service
async updateTask(userId: string, taskId: string, dto: UpdateTaskDto) {
  const task = await this.taskRepo.findById(taskId);
  const canUpdateAll = hasPermission(user, 'tasks:update');
  const canUpdateAssigned = hasPermission(user, 'tasks:update:assigned');
  
  if (!canUpdateAll && !(canUpdateAssigned && task.assigneeId === userId)) {
    throw new ForbiddenError();
  }
  // ...
}
```

---

## Default System Roles (Seed Data)

| Slug | Name | Permission Count |
|------|------|-----------------|
| `admin` | Administrator | ALL |
| `hr` | HR Manager | ~35 |
| `team_lead` | Team Lead | ~45 |
| `team_member` | Team Member | ~25 |
| `uiux_designer` | UI/UX Designer | ~28 |
| `developer` | Developer | ~28 |
| `tester` | Tester | ~28 |
| `client` | Client | ~12 |

---

## Permission Caching (Redis)

```
Key: permissions:{organizationId}:{userId}
TTL: 300 seconds (5 min)
Invalidation: On role change, permission update, user disable
```

JWT contains permission snapshot; Redis cache used for permission refresh without re-login.

---

*Document Version: 1.0*
