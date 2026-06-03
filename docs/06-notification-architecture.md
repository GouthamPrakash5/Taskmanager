# Notification Architecture

## Overview

Multi-channel notification system supporting **In-App**, **Toast**, and **Email** delivery via event-driven pipeline.

```mermaid
flowchart TB
    subgraph Triggers
        SVC[Domain Services]
        CRON[Scheduled Jobs]
    end

    subgraph Event Layer
        EB[Event Bus]
        EP[Event Processor]
    end

    subgraph Queue Layer
        NQ[notifications queue]
        EQ[email queue]
        SQ[scheduled queue]
    end

    subgraph Workers
        NW[Notification Worker]
        EW[Email Worker]
        SW[Scheduler Worker]
    end

    subgraph Delivery
        DB[(notifications collection)]
        SIO[Socket.IO]
        SMTP[Nodemailer / SES]
    end

    SVC --> EB
    CRON --> SQ
    EB --> EP
    EP --> NQ
    EP --> EQ
    NQ --> NW
    EQ --> EW
    SQ --> SW
    NW --> DB
    NW --> SIO
    EW --> SMTP
    SW --> EB
```

---

## Notification Types

| Type Slug | Trigger | Channels | Recipients |
|-----------|---------|----------|------------|
| `task_assigned` | Task assignee changed | in_app, toast, email | New assignee |
| `task_reassigned` | Task removed from user | in_app, toast | Previous assignee |
| `task_due_soon` | 24h before due date | in_app, toast, email | Assignee |
| `task_overdue` | Past due date | in_app, toast, email | Assignee, Team Lead |
| `task_comment` | Comment added | in_app, toast | Assignee, watchers |
| `ticket_created` | New ticket raised | in_app, toast, email | Project team lead, assignee |
| `ticket_assigned` | Ticket assigned | in_app, toast, email | Assignee |
| `ticket_updated` | Status/priority change | in_app, toast | Followers, reporter |
| `ticket_sla_warning` | SLA 80% elapsed | in_app, toast, email | Assignee, team lead |
| `ticket_sla_breached` | SLA exceeded | in_app, toast, email | Assignee, team lead, admin |
| `ticket_client_reply` | Client commented | in_app, toast, email | Assignee, followers |
| `leave_submitted` | Leave request created | in_app, email | Approver |
| `leave_approved` | Leave approved | in_app, toast, email | Requester |
| `leave_rejected` | Leave rejected | in_app, toast, email | Requester |
| `salary_slip_generated` | PDF generated | in_app, email | Employee |
| `offer_letter_sent` | Offer emailed | email | Candidate |
| `workflow_submitted` | Stage submitted | in_app, toast, email | Approvers |
| `workflow_approved` | Stage approved | in_app, toast | Stage assignees, team lead |
| `workflow_rejected` | Stage rejected | in_app, toast, email | Stage assignees |
| `workflow_rework` | Sent back for rework | in_app, toast, email | Stage assignees |
| `chat_mention` | @mentioned in chat | in_app, toast | Mentioned user |
| `document_uploaded` | HR uploaded doc | in_app, email | Employee |
| `user_welcome` | Account created | email | New user |
| `password_reset` | Reset requested | email | User |
| `email_verification` | Registration | email | User |

---

## Event → Notification Pipeline

```mermaid
sequenceDiagram
    participant S as TaskService
    participant EB as EventBus
    participant Q as BullMQ
    participant W as NotificationWorker
    participant DB as MongoDB
    participant SIO as Socket.IO
    participant E as EmailWorker

    S->>S: assignTask(taskId, assigneeId)
    S->>EB: emit('task.assigned', payload)
    EB->>Q: add('notifications', job)
    Q->>W: process job
    W->>W: Resolve recipients & preferences
    W->>W: Build notification from template
    W->>DB: Insert notification document
    W->>SIO: Emit notification:new to user room
    W->>SIO: Emit notification:toast
    W->>Q: add('email', emailJob) if email enabled
    Q->>E: process email job
    E->>E: Render HTML template
    E->>E: Send via Nodemailer
```

---

## Notification Document Schema

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,              // recipient
  type: String,                  // task_assigned
  title: String,                 // "Task assigned to you"
  message: String,               // "You have been assigned PROJ-42: Fix login bug"
  data: {
    taskId: ObjectId,
    projectId: ObjectId,
    actionUrl: String            // "/tasks/abc123"
  },
  channels: ['in_app', 'toast', 'email'],
  priority: String,              // low|normal|high|urgent
  isRead: Boolean,
  readAt: Date,
  emailSent: Boolean,
  emailSentAt: Date,
  emailError: String,
  groupKey: String,              // for deduplication e.g. "task_overdue:taskId"
  expiresAt: Date,               // optional TTL
  createdAt: Date
}
```

---

## User Notification Preferences

Stored in `users.preferences.notifications`:

```javascript
{
  email: {
    task_assigned: true,
    task_overdue: true,
    ticket_created: false,
    leave_approved: true,
    digest: 'instant'            // instant | daily | weekly
  },
  inApp: {
    enabled: true,
    // all types enabled by default; opt-out per type
  },
  quietHours: {
    enabled: false,
    start: '22:00',
    end: '08:00',
    timezone: 'Asia/Kolkata'
  }
}
```

**Preference resolution order**:
1. User opt-out for specific type → skip that channel
2. Quiet hours → queue for later (email only)
3. Digest mode → batch into daily/weekly email job

---

## Template System

### In-App Templates

```typescript
const templates: Record<NotificationType, TemplateFn> = {
  task_assigned: (data) => ({
    title: 'Task Assigned',
    message: `You have been assigned ${data.taskId}: ${data.title}`,
    actionUrl: `/tasks/${data.taskId}`,
  }),
  // ...
};
```

### Email Templates

```
backend/src/infrastructure/email/templates/
├── base.hbs                    # Layout wrapper
├── task-assigned.hbs
├── task-overdue.hbs
├── ticket-created.hbs
├── leave-approved.hbs
├── salary-slip-ready.hbs
├── workflow-approval-required.hbs
├── password-reset.hbs
├── email-verification.hbs
└── daily-digest.hbs
```

Handlebars templates with organization branding variables.

---

## Toast Notification Rules

| Priority | Behavior |
|----------|----------|
| `urgent` | Red toast, 10s duration, sound optional |
| `high` | Orange toast, 7s |
| `normal` | Blue toast, 5s |
| `low` | Subtle toast, 3s |

Toasts emitted via Socket.IO `notification:toast` — not persisted (in-app notification IS persisted).

---

## Scheduled Notification Jobs

| Job | Schedule | Action |
|-----|----------|--------|
| `check-overdue-tasks` | Every hour | Find overdue tasks → emit `task.overdue` |
| `check-due-soon-tasks` | Every 6 hours | Tasks due in 24h → emit `task.due_soon` |
| `check-ticket-sla` | Every 15 min | SLA warnings and breaches |
| `daily-digest-email` | Daily 8 AM (org TZ) | Batch unread notifications |
| `weekly-digest-email` | Monday 8 AM | Weekly summary |
| `cleanup-notifications` | Daily 2 AM | Archive read notifications > 90 days |

---

## Deduplication Strategy

Prevent notification spam using `groupKey`:

```typescript
// Same groupKey within 1 hour → update existing instead of create new
const existing = await Notification.findOne({
  userId,
  groupKey: `task_overdue:${taskId}`,
  createdAt: { $gte: oneHourAgo }
});

if (existing) {
  await Notification.updateOne({ _id: existing._id }, { $set: { message: updatedMessage } });
  return;
}
```

---

## Frontend Integration

```typescript
// useNotifications hook
const { data, fetchNextPage } = useInfiniteQuery({
  queryKey: ['notifications'],
  queryFn: ({ pageParam }) => notificationApi.list({ cursor: pageParam }),
});

// Socket listener in NotificationProvider
socket.on('notification:new', (payload) => {
  queryClient.invalidateQueries({ queryKey: ['notifications'] });
  setUnreadCount(prev => prev + 1);
});

socket.on('notification:toast', (payload) => {
  toast({ title: payload.title, description: payload.message, variant: payload.type });
});
```

**UI Components**:
- `NotificationBell` — header icon with unread badge
- `NotificationPanel` — slide-over list with mark-all-read
- `NotificationItem` — clickable, navigates to `actionUrl`

---

## API Endpoints (Notifications Module)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | List notifications (paginated) |
| GET | `/api/v1/notifications/unread-count` | Unread count |
| PATCH | `/api/v1/notifications/:id/read` | Mark as read |
| PATCH | `/api/v1/notifications/read-all` | Mark all read |
| DELETE | `/api/v1/notifications/:id` | Dismiss notification |
| GET | `/api/v1/notifications/preferences` | Get preferences |
| PUT | `/api/v1/notifications/preferences` | Update preferences |

---

## Failure Handling

| Failure | Strategy |
|---------|----------|
| Email send failure | Retry 3x with exponential backoff; log error on notification doc |
| Socket emit failure (user offline) | Notification persisted in DB; delivered on next login |
| Queue job failure | BullMQ retry 5x; dead letter queue for manual review |
| Template render error | Fallback plain-text email; alert ops via logs |

---

## Metrics & Monitoring

- `notifications_sent_total{type, channel}` — Prometheus counter
- `notifications_delivery_duration_seconds` — histogram
- `email_send_failures_total` — counter
- Alert: email failure rate > 5% over 15 min

---

*Document Version: 1.0*
