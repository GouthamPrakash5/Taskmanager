# Redis & BullMQ Queue Architecture

## Redis Usage Map

```mermaid
flowchart TB
    subgraph Redis Instance / Cluster
        SESSIONS[Sessions & Refresh Tokens]
        PERMS[Permission Cache]
        RATELIMIT[Rate Limit Counters]
        PRESENCE[Presence & Typing]
        SOCKET_ADAPTER[Socket.IO Adapter Pub/Sub]
        BULLMQ[BullMQ Job Queues]
        CACHE[General Cache]
    end

    API[Express API] --> SESSIONS
    API --> PERMS
    API --> RATELIMIT
    API --> PRESENCE
    API --> SOCKET_ADAPTER
    API --> BULLMQ
    API --> CACHE
    WORKERS[BullMQ Workers] --> BULLMQ
    WORKERS --> CACHE
```

---

## Redis Key Schema

| Key Pattern | Type | TTL | Purpose |
|-------------|------|-----|---------|
| `refresh:{jti}` | STRING (JSON) | 7d | Refresh token metadata |
| `sessions:{userId}` | HASH | 7d | Active sessions per user |
| `permissions:{orgId}:{userId}` | STRING (JSON) | 5m | Cached permission array |
| `ratelimit:global:{ip}` | STRING | 1m | Global rate limit counter |
| `ratelimit:auth:{ip}` | STRING | 15m | Auth endpoint rate limit |
| `ratelimit:socket:{userId}:{event}` | STRING | 1m | Socket event rate limit |
| `presence:{orgId}:{userId}` | STRING (JSON) | 120s | User presence state |
| `presence:org:{orgId}` | SET | — | Online user IDs |
| `typing:{roomId}:{userId}` | STRING | 5s | Typing indicator |
| `cache:project:{projectId}` | STRING (JSON) | 10m | Project detail cache |
| `cache:dashboard:{orgId}:{role}` | STRING (JSON) | 5m | Dashboard aggregation cache |
| `lock:sprint:activate:{projectId}` | STRING | 30s | Distributed lock |
| `lock:salary:generate:{orgId}:{month}` | STRING | 5m | Prevent duplicate generation |
| `counter:task:{orgId}:{projectId}` | STRING | — | Task ID sequence (backup to Mongo) |
| `socket:emit` | PUB/SUB channel | — | Cross-instance socket emit |

---

## BullMQ Queue Definitions

```mermaid
flowchart LR
    PRODUCERS[API Services / Cron]

    PRODUCERS --> Q1[notifications]
    PRODUCERS --> Q2[email]
    PRODUCERS --> Q3[pdf]
    PRODUCERS --> Q4[audit]
    PRODUCERS --> Q5[analytics]
    PRODUCERS --> Q6[scheduled]
    PRODUCERS --> Q7[file-processing]

    Q1 --> W1[notification-worker]
    Q2 --> W2[email-worker]
    Q3 --> W3[pdf-worker]
    Q4 --> W4[audit-worker]
    Q5 --> W5[analytics-worker]
    Q6 --> W6[scheduler-worker]
    Q7 --> W7[file-worker]
```

---

## Queue Specifications

### 1. `notifications` Queue

| Property | Value |
|----------|-------|
| **Purpose** | Process domain events → create in-app notifications + trigger toasts |
| **Concurrency** | 10 |
| **Retry** | 5 attempts, exponential backoff (1s, 2s, 4s, 8s, 16s) |
| **Priority** | 1 (urgent) – 10 (low); SLA breaches = 1 |
| **Dead Letter** | `notifications:failed` after max retries |

**Job Data Schema**:
```typescript
interface NotificationJob {
  type: NotificationType;
  organizationId: string;
  recipientIds: string[];
  data: Record<string, unknown>;
  channels?: ('in_app' | 'toast' | 'email')[];
  priority?: number;
  groupKey?: string;
}
```

**Producer Example**:
```typescript
await notificationQueue.add('task.assigned', {
  type: 'task_assigned',
  organizationId,
  recipientIds: [assigneeId],
  data: { taskId, title, projectId },
  channels: ['in_app', 'toast', 'email'],
}, { priority: 3 });
```

---

### 2. `email` Queue

| Property | Value |
|----------|-------|
| **Purpose** | Send transactional and digest emails |
| **Concurrency** | 5 (respect SMTP rate limits) |
| **Retry** | 3 attempts, backoff 30s |
| **Rate Limit** | Max 100 jobs/min |

**Job Data Schema**:
```typescript
interface EmailJob {
  to: string | string[];
  subject: string;
  template: string;
  context: Record<string, unknown>;
  organizationId: string;
  notificationId?: string;  // link back for status update
  attachments?: { filename: string; s3Key: string }[];
}
```

---

### 3. `pdf` Queue

| Property | Value |
|----------|-------|
| **Purpose** | Generate salary slips, offer letters |
| **Concurrency** | 3 |
| **Retry** | 2 attempts |
| **Timeout** | 60 seconds per job |

**Job Types**:
- `salary-slip.generate` — single employee
- `salary-slip.batch` — all employees for month
- `offer-letter.generate` — single offer letter

**Flow**:
```
Job → PDFKit render → Upload S3 → Update MongoDB doc → Queue notification job
```

---

### 4. `audit` Queue

| Property | Value |
|----------|-------|
| **Purpose** | Async audit log writes (non-blocking API) |
| **Concurrency** | 20 |
| **Retry** | 10 attempts (audit must not be lost) |
| **Priority** | Always high |

**Job Data Schema**:
```typescript
interface AuditJob {
  organizationId: string;
  actorId: string;
  action: string;
  resource: string;
  resourceId: string;
  changes?: { before: object; after: object };
  ipAddress: string;
  userAgent: string;
  requestId: string;
}
```

---

### 5. `analytics` Queue

| Property | Value |
|----------|-------|
| **Purpose** | Update analytics snapshots, invalidate dashboard cache |
| **Concurrency** | 5 |
| **Retry** | 3 attempts |
| **Debounce** | Coalesce rapid updates via `jobId` deduplication |

**Job Types**:
- `dashboard.invalidate` — bust Redis cache keys
- `metrics.task.completed` — increment counters
- `metrics.sprint.update` — recalculate sprint metrics

---

### 6. `scheduled` Queue

| Property | Value |
|----------|-------|
| **Purpose** | Cron-triggered recurring jobs |
| **Concurrency** | 2 |
| **Repeatable** | BullMQ repeatable jobs with cron patterns |

**Scheduled Jobs**:

| Job Name | Cron | Description |
|----------|------|-------------|
| `overdue-tasks-check` | `0 * * * *` | Hourly overdue detection |
| `due-soon-tasks-check` | `0 */6 * * *` | Every 6 hours |
| `ticket-sla-check` | `*/15 * * * *` | Every 15 minutes |
| `daily-digest` | `0 8 * * *` | Daily email digest |
| `weekly-digest` | `0 8 * * 1` | Weekly summary |
| `notification-cleanup` | `0 2 * * *` | Archive old notifications |
| `session-cleanup` | `0 3 * * *` | Remove expired sessions |
| `attendance-auto-absent` | `0 10 * * 1-5` | Mark absent if no check-in |

---

### 7. `file-processing` Queue

| Property | Value |
|----------|-------|
| **Purpose** | Post-upload processing (thumbnails, virus scan hook) |
| **Concurrency** | 5 |
| **Retry** | 2 attempts |

**Job Types**:
- `file.validate` — MIME verification, size check
- `file.thumbnail` — Generate image thumbnails for chat
- `file.scan` — External AV scan integration hook

---

## Queue Manager Implementation

```typescript
// infrastructure/queue/queueManager.ts
export class QueueManager {
  private queues: Map<string, Queue> = new Map();
  private workers: Map<string, Worker> = new Map();

  registerQueue(name: string, options?: QueueOptions): Queue;
  registerWorker(name: string, processor: Processor, concurrency?: number): Worker;
  addJob(queueName: string, jobName: string, data: unknown, opts?: JobsOptions): Promise<Job>;
  getQueueEvents(queueName: string): QueueEvents;
  async gracefulShutdown(): Promise<void>;
}
```

---

## Job Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Active: Worker picks up
    Active --> Completed: Success
    Active --> Failed: Error
    Failed --> Waiting: Retry (if attempts remain)
    Failed --> DeadLetter: Max retries exceeded
    Completed --> [*]
    DeadLetter --> [*]
```

---

## Producer Patterns (Service Layer)

```typescript
// Event bus publishes to multiple queues
eventBus.on('task.assigned', async (event) => {
  await Promise.all([
    queueManager.addJob('notifications', 'task.assigned', { ... }),
    queueManager.addJob('audit', 'task.updated', { ... }),
    queueManager.addJob('analytics', 'dashboard.invalidate', {
      keys: [`cache:dashboard:${orgId}:team_lead`]
    }),
  ]);
});
```

**Rules**:
- API response NEVER waits for queue job completion
- Critical path: DB write → emit event → return response
- Idempotent job processors (safe to retry)

---

## Worker Deployment (PM2)

```javascript
// ecosystem.config.js
module.exports = {
  apps: [
    { name: 'api', script: 'dist/server.js', instances: 'max', exec_mode: 'cluster' },
    { name: 'worker-notifications', script: 'dist/workers/notification.worker.js', instances: 2 },
    { name: 'worker-email', script: 'dist/workers/email.worker.js', instances: 1 },
    { name: 'worker-pdf', script: 'dist/workers/pdf.worker.js', instances: 1 },
    { name: 'worker-audit', script: 'dist/workers/audit.worker.js', instances: 2 },
    { name: 'worker-scheduler', script: 'dist/workers/scheduler.worker.js', instances: 1 },
  ]
};
```

---

## Redis High Availability

**Production**: AWS ElastiCache Redis Cluster Mode Enabled
- Minimum 3 shards, 1 replica per shard
- BullMQ compatible with Redis Cluster (hash-tag prefixes: `{notifications}`)

**Connection Config**:
```typescript
const connection = {
  host: process.env.REDIS_HOST,
  port: 6379,
  password: process.env.REDIS_PASSWORD,
  tls: process.env.NODE_ENV === 'production' ? {} : undefined,
  maxRetriesPerRequest: null,  // Required for BullMQ
};
```

---

## Monitoring

### BullMQ Dashboard
- `@bull-board/express` mounted at `/admin/queues` (admin-only)

### Metrics
```
bullmq_jobs_completed_total{queue}
bullmq_jobs_failed_total{queue}
bullmq_jobs_active{queue}
bullmq_job_duration_seconds{queue}
redis_connected_clients
redis_memory_used_bytes
```

### Alerts
| Condition | Action |
|-----------|--------|
| Queue depth > 1000 for 5 min | Scale workers |
| Failed jobs > 50/hour | Page on-call |
| Redis memory > 80% | Review TTLs, scale cluster |
| Job processing p95 > 30s | Investigate bottleneck |

---

## Graceful Shutdown

```typescript
process.on('SIGTERM', async () => {
  await queueManager.gracefulShutdown();  // Stop accepting, finish active jobs
  await redisClient.quit();
  process.exit(0);
});
```

---

*Document Version: 1.0*
