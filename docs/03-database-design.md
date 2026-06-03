# MongoDB Database Design

## Design Principles

- **Multi-tenancy**: Every tenant-scoped document includes `organizationId: ObjectId`
- **Soft delete**: `deletedAt: Date | null` on all primary collections
- **Timestamps**: `createdAt`, `updatedAt` via Mongoose plugin
- **Audit trail**: Separate `auditLogs` collection (immutable)
- **Denormalization**: Strategic denormalization for read performance (e.g., assignee name on tasks)
- **References**: ObjectId refs with selective population; avoid deep nesting

---

## Entity Relationship Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : has
    ORGANIZATIONS ||--o{ DEPARTMENTS : has
    ORGANIZATIONS ||--o{ TEAMS : has
    ORGANIZATIONS ||--o{ PROJECTS : has

    ROLES ||--o{ USERS : assigned
    PERMISSIONS }o--o{ ROLES : grants

    DEPARTMENTS ||--o{ TEAMS : contains
    TEAMS ||--o{ USERS : members

    USERS ||--o| EMPLOYEE_PROFILES : has
    USERS ||--o{ PROJECT_MEMBERS : participates
    USERS ||--o{ TASKS : assigned
    USERS ||--o{ TICKETS : assigned
    USERS ||--o{ ATTENDANCE : records
    USERS ||--o{ LEAVES : requests
    USERS ||--o{ SALARY_SLIPS : receives
    USERS ||--o{ DOCUMENTS : owns

    PROJECTS ||--o{ PROJECT_MEMBERS : has
    PROJECTS ||--o{ SPRINTS : contains
    PROJECTS ||--o{ TASKS : contains
    PROJECTS ||--o{ TICKETS : contains
    PROJECTS ||--o{ WORKFLOW_STAGES : tracks
    PROJECTS }o--|| USERS : teamLead
    PROJECTS }o--o| USERS : client

    SPRINTS ||--o{ TASKS : contains

    TASKS ||--o{ SUBTASKS : has
    TASKS ||--o{ TASK_COMMENTS : has
    TASKS ||--o{ TASK_HISTORY : tracks
    TASKS }o--o{ TASKS : related

    TICKETS ||--o{ TICKET_COMMENTS : has
    TICKETS ||--o{ TICKET_FOLLOWERS : has

    CHAT_ROOMS ||--o{ CHAT_PARTICIPANTS : has
    CHAT_ROOMS ||--o{ CHAT_MESSAGES : contains

    USERS ||--o{ NOTIFICATIONS : receives
    WORKFLOW_STAGES ||--o{ WORKFLOW_APPROVALS : has

    ORGANIZATIONS {
        ObjectId _id PK
        string name
        string slug
        string plan
        boolean isActive
        date createdAt
    }

    USERS {
        ObjectId _id PK
        ObjectId organizationId FK
        string email UK
        string passwordHash
        string firstName
        string lastName
        ObjectId roleId FK
        ObjectId departmentId FK
        ObjectId teamId FK
        boolean isActive
        boolean emailVerified
        date lastLoginAt
        date deletedAt
    }

    ROLES {
        ObjectId _id PK
        ObjectId organizationId FK
        string name UK
        string slug
        array permissions
        boolean isSystem
    }

    PROJECTS {
        ObjectId _id PK
        ObjectId organizationId FK
        string name
        string description
        ObjectId clientId FK
        ObjectId teamLeadId FK
        date startDate
        date endDate
        string status
        date deletedAt
    }

    TASKS {
        ObjectId _id PK
        ObjectId organizationId FK
        string taskId UK
        string title
        ObjectId projectId FK
        ObjectId sprintId FK
        ObjectId assigneeId FK
        string status
        string priority
        number estimateHours
        number loggedHours
        date dueDate
        date deletedAt
    }

    TICKETS {
        ObjectId _id PK
        ObjectId organizationId FK
        string ticketNumber UK
        string title
        ObjectId projectId FK
        ObjectId assigneeId FK
        string status
        string priority
        date slaDueAt
        date deletedAt
    }
```

---

## Collection Schemas

### organizations

```javascript
{
  _id: ObjectId,
  name: String,                    // required, indexed
  slug: String,                    // unique, indexed
  plan: String,                    // free | starter | enterprise
  settings: {
    timezone: String,
    dateFormat: String,
    workingHours: { start: String, end: String },
    leavePolicy: { annualDays: Number }
  },
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { slug: 1 } unique
```

### users

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,        // required, indexed
  email: String,                   // required
  passwordHash: String,
  firstName: String,
  lastName: String,
  avatar: String,                  // S3 key
  phone: String,
  roleId: ObjectId,
  roleSlug: String,                // denormalized: admin|hr|team_lead|...
  departmentId: ObjectId,
  teamId: ObjectId,
  managerId: ObjectId,             // reporting manager
  isActive: Boolean,
  emailVerified: Boolean,
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,
  lastLoginAt: Date,
  lastLoginIp: String,
  preferences: {
    notifications: { email: Boolean, inApp: Boolean },
    theme: String
  },
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes:
// { organizationId: 1, email: 1 } unique partialFilter: { deletedAt: null }
// { organizationId: 1, roleSlug: 1 }
// { organizationId: 1, teamId: 1 }
// { organizationId: 1, departmentId: 1 }
// { organizationId: 1, isActive: 1 }
```

### roles

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,        // null for system roles
  name: String,
  slug: String,                    // admin|hr|team_lead|team_member|uiux|developer|tester|client
  description: String,
  permissions: [String],           // permission slugs
  isSystem: Boolean,               // cannot delete system roles
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, slug: 1 } unique
```

### permissions

```javascript
{
  _id: ObjectId,
  slug: String,                    // e.g. tasks:create
  name: String,
  module: String,                  // tasks|tickets|hr|...
  description: String,
  createdAt: Date
}
// Indexes: { slug: 1 } unique, { module: 1 }
```

### departments

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  name: String,
  code: String,
  headId: ObjectId,                // department head user
  description: String,
  isActive: Boolean,
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, name: 1 } unique partialFilter deletedAt null
```

### teams

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  departmentId: ObjectId,
  name: String,
  leadId: ObjectId,
  memberIds: [ObjectId],
  description: String,
  isActive: Boolean,
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, departmentId: 1 }, { organizationId: 1, memberIds: 1 }
```

### employeeProfiles

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,                // unique per org
  employeeId: String,              // EMP-001
  dateOfJoining: Date,
  dateOfBirth: Date,
  gender: String,
  address: { street, city, state, country, zip },
  emergencyContact: { name, phone, relation },
  designation: String,
  employmentType: String,          // full_time|contract|intern
  bankDetails: {                    // encrypted at rest
    accountNumber: String,
    ifscCode: String,
    bankName: String
  },
  documents: [{ type, s3Key, uploadedAt }],
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, userId: 1 } unique
//          { organizationId: 1, employeeId: 1 } unique
```

### projects

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  name: String,
  description: String,
  clientId: ObjectId,
  teamLeadId: ObjectId,
  status: String,                  // planned|active|on_hold|completed
  startDate: Date,
  endDate: Date,
  tags: [String],
  settings: {
    taskPrefix: String,            // e.g. "PROJ"
    ticketPrefix: String
  },
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId
}
// Indexes:
// { organizationId: 1, status: 1 }
// { organizationId: 1, teamLeadId: 1 }
// { organizationId: 1, clientId: 1 }
// { organizationId: 1, name: 1 } text index optional
```

### projectMembers

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  projectId: ObjectId,
  userId: ObjectId,
  role: String,                    // lead|member|viewer|client
  joinedAt: Date,
  createdAt: Date
}
// Indexes: { organizationId: 1, projectId: 1, userId: 1 } unique
//          { organizationId: 1, userId: 1 }
```

### sprints

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  projectId: ObjectId,
  name: String,
  goal: String,
  startDate: Date,
  endDate: Date,
  status: String,                  // planned|active|completed
  completedAt: Date,
  metrics: {
    totalTasks: Number,
    completedTasks: Number,
    totalStoryPoints: Number,
    completedStoryPoints: Number
  },
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes:
// { organizationId: 1, projectId: 1, status: 1 }
// Partial unique: { projectId: 1, status: 'active' } where deletedAt null — ONE active sprint per project
```

### tasks

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  taskId: String,                  // PROJ-123 auto-generated
  title: String,
  description: String,
  acceptanceCriteria: [String],
  projectId: ObjectId,
  sprintId: ObjectId,              // nullable (backlog)
  assigneeId: ObjectId,
  assigneeName: String,            // denormalized
  reporterId: ObjectId,
  status: String,                  // todo|in_progress|blocked|in_review|done|reopened
  priority: String,                // low|medium|high|critical
  startDate: Date,
  dueDate: Date,
  estimateHours: Number,
  loggedHours: Number,
  storyPoints: Number,
  tags: [String],
  attachments: [{ name, s3Key, mimeType, size, uploadedBy, uploadedAt }],
  relatedTaskIds: [ObjectId],
  position: Number,                // Kanban column order
  isOverdue: Boolean,              // computed by scheduler
  completedAt: Date,
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId
}
// Indexes:
// { organizationId: 1, taskId: 1 } unique
// { organizationId: 1, projectId: 1, status: 1, position: 1 }
// { organizationId: 1, sprintId: 1, status: 1 }
// { organizationId: 1, assigneeId: 1, status: 1 }
// { organizationId: 1, dueDate: 1, status: 1 } — overdue queries
// { organizationId: 1, projectId: 1, title: 'text', description: 'text' }
```

### subtasks

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  taskId: ObjectId,                // parent task
  title: String,
  isCompleted: Boolean,
  assigneeId: ObjectId,
  position: Number,
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, taskId: 1, position: 1 }
```

### taskComments

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  taskId: ObjectId,
  authorId: ObjectId,
  authorName: String,
  content: String,
  mentions: [ObjectId],
  attachments: [{ name, s3Key, mimeType }],
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, taskId: 1, createdAt: -1 }
```

### taskHistory

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  taskId: ObjectId,
  actorId: ObjectId,
  action: String,                  // status_changed|assigned|comment_added|...
  field: String,
  oldValue: Mixed,
  newValue: Mixed,
  metadata: Object,
  createdAt: Date                  // immutable, no updatedAt
}
// Indexes: { organizationId: 1, taskId: 1, createdAt: -1 }
// TTL optional: none (retain for audit)
```

### tickets

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  ticketNumber: String,            // TKT-0001
  title: String,
  description: String,
  category: String,                  // bug|feature|support|incident
  priority: String,
  projectId: ObjectId,
  reporterId: ObjectId,
  assigneeId: ObjectId,
  status: String,                  // new|open|in_progress|on_hold|resolved|closed|reopened
  sla: {
    responseDueAt: Date,
    resolutionDueAt: Date,
    respondedAt: Date,
    resolvedAt: Date,
    breached: Boolean
  },
  satisfaction: { rating: Number, feedback: String, ratedAt: Date },
  attachments: [{ name, s3Key, mimeType, uploadedBy, isInternal: Boolean }],
  tags: [String],
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes:
// { organizationId: 1, ticketNumber: 1 } unique
// { organizationId: 1, projectId: 1, status: 1 }
// { organizationId: 1, assigneeId: 1, status: 1 }
// { organizationId: 1, 'sla.resolutionDueAt': 1, status: 1 }
```

### ticketComments

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  ticketId: ObjectId,
  authorId: ObjectId,
  content: String,
  isInternal: Boolean,             // hidden from client
  attachments: [{ name, s3Key }],
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, ticketId: 1, createdAt: -1 }
```

### ticketFollowers

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  ticketId: ObjectId,
  userId: ObjectId,
  createdAt: Date
}
// Indexes: { organizationId: 1, ticketId: 1, userId: 1 } unique
```

### attendance

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,
  date: Date,                      // date only (YYYY-MM-DD normalized)
  checkIn: Date,
  checkOut: Date,
  status: String,                  // present|absent|half_day|wfh|holiday
  workHours: Number,
  location: { lat: Number, lng: Number },  // optional geo
  notes: String,
  approvedBy: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, userId: 1, date: 1 } unique
//          { organizationId: 1, date: 1, status: 1 }
```

### leaves

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,
  type: String,                    // annual|sick|personal|unpaid
  startDate: Date,
  endDate: Date,
  days: Number,
  reason: String,
  status: String,                  // pending|approved|rejected|cancelled
  approverId: ObjectId,
  approvedAt: Date,
  rejectionReason: String,
  attachments: [{ name, s3Key }],
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, userId: 1, status: 1 }
//          { organizationId: 1, approverId: 1, status: 1 }
```

### salaryComponents

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,
  effectiveFrom: Date,
  components: {
    basic: Number,
    hra: Number,
    allowances: [{ name, amount }],
    deductions: [{ name, amount }]
  },
  grossSalary: Number,
  netSalary: Number,
  currency: String,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, userId: 1, isActive: 1 }
```

### salarySlips

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,
  month: Number,                   // 1-12
  year: Number,
  components: Object,              // snapshot at generation time
  grossSalary: Number,
  netSalary: Number,
  s3Key: String,                   // PDF location
  generatedBy: ObjectId,
  generatedAt: Date,
  createdAt: Date
}
// Indexes: { organizationId: 1, userId: 1, year: 1, month: 1 } unique
```

### offerLetters

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  candidateName: String,
  candidateEmail: String,
  position: String,
  departmentId: ObjectId,
  joiningDate: Date,
  salary: Number,
  templateId: ObjectId,
  content: String,                 // rendered HTML/Markdown
  s3Key: String,
  status: String,                  // draft|sent|accepted|declined
  sentAt: Date,
  sentBy: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
```

### documents

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,                // owner employee
  name: String,
  type: String,                    // id_proof|contract|certificate|other
  s3Key: String,
  mimeType: String,
  size: Number,
  isArchived: Boolean,
  uploadedBy: ObjectId,
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, userId: 1, isArchived: 1 }
```

### chatRooms

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  type: String,                    // direct|team|project|ticket
  name: String,
  referenceId: ObjectId,           // projectId|ticketId|teamId|null for DM
  lastMessage: {
    content: String,
    senderId: ObjectId,
    sentAt: Date
  },
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, type: 1, referenceId: 1 }
//          { organizationId: 1, type: 'direct', participants: 1 } for DM lookup
```

### chatParticipants

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  roomId: ObjectId,
  userId: ObjectId,
  role: String,                    // admin|member
  lastReadAt: Date,
  unreadCount: Number,
  joinedAt: Date,
  leftAt: Date
}
// Indexes: { organizationId: 1, roomId: 1, userId: 1 } unique
//          { organizationId: 1, userId: 1, leftAt: 1 }
```

### chatMessages

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  roomId: ObjectId,
  senderId: ObjectId,
  senderName: String,
  content: String,
  type: String,                    // text|file|system
  attachments: [{ name, s3Key, mimeType, size }],
  readBy: [{ userId, readAt }],
  replyToId: ObjectId,
  isEdited: Boolean,
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, roomId: 1, createdAt: -1 }
//          { organizationId: 1, roomId: 1, _id: -1 } for pagination
```

### notifications

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  userId: ObjectId,
  type: String,                    // task_assigned|ticket_created|leave_approved|...
  title: String,
  message: String,
  data: Object,                    // { taskId, projectId, ... }
  channels: [String],              // in_app|email|toast
  isRead: Boolean,
  readAt: Date,
  emailSent: Boolean,
  createdAt: Date
}
// Indexes: { organizationId: 1, userId: 1, isRead: 1, createdAt: -1 }
// TTL: optional 90-day TTL on read notifications
```

### workflowStages

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  projectId: ObjectId,
  stage: String,                   // intake|uiux_design|design_approval|development|testing|final_approval|release
  order: Number,
  status: String,                  // not_started|in_progress|submitted|approved|rejected
  assigneeIds: [ObjectId],
  startedAt: Date,
  submittedAt: Date,
  completedAt: Date,
  notes: String,
  attachments: [{ name, s3Key }],
  createdAt: Date,
  updatedAt: Date
}
// Indexes: { organizationId: 1, projectId: 1, order: 1 } unique
```

### workflowApprovals

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  projectId: ObjectId,
  stageId: ObjectId,
  approverId: ObjectId,
  approverRole: String,            // internal|client
  action: String,                  // approved|rejected|rework
  comments: String,
  createdAt: Date                  // immutable
}
// Indexes: { organizationId: 1, projectId: 1, stageId: 1, createdAt: -1 }
```

### auditLogs

```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  actorId: ObjectId,
  actorEmail: String,
  action: String,                  // CREATE|UPDATE|DELETE|LOGIN|LOGOUT|...
  resource: String,                // users|tasks|tickets|...
  resourceId: ObjectId,
  changes: { before: Object, after: Object },
  ipAddress: String,
  userAgent: String,
  requestId: String,
  metadata: Object,
  createdAt: Date                  // immutable, no updates
}
// Indexes:
// { organizationId: 1, createdAt: -1 }
// { organizationId: 1, actorId: 1, createdAt: -1 }
// { organizationId: 1, resource: 1, resourceId: 1, createdAt: -1 }
```

---

## Aggregation Strategies

### Sprint Burndown

```javascript
db.tasks.aggregate([
  { $match: { organizationId, sprintId, deletedAt: null } },
  { $group: {
      _id: { date: { $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" } }, status: "$status" },
      count: { $sum: 1 },
      points: { $sum: "$storyPoints" }
  }},
  { $sort: { "_id.date": 1 } }
])
```

### Dashboard KPIs (Admin)

```javascript
// Parallel aggregations via Promise.all:
// - project count by status
// - task completion rate (last 30 days)
// - open tickets by priority
// - attendance rate (current month)
// - active users (last 7 days)
```

### Workload Analytics

```javascript
db.tasks.aggregate([
  { $match: { organizationId, status: { $nin: ['done'] }, deletedAt: null } },
  { $group: {
      _id: "$assigneeId",
      taskCount: { $sum: 1 },
      totalHours: { $sum: "$estimateHours" },
      overdueCount: { $sum: { $cond: ["$isOverdue", 1, 0] } }
  }},
  { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } }
])
```

---

## Soft Delete Implementation

Mongoose plugin applied to all primary schemas:

```javascript
schema.plugin(softDeletePlugin, {
  deletedAtField: 'deletedAt',
  overrideMethods: 'all'  // find, findOne, countDocuments exclude deleted
});
// Hard delete only for GDPR erasure via admin service
```

---

## Counter Collections (Auto-increment IDs)

```javascript
// counters collection
{
  _id: String,                     // "tasks:orgId:projectId" or "tickets:orgId"
  seq: Number
}
// Atomic $inc for taskId (PROJ-001) and ticketNumber (TKT-0001)
```

---

## Data Migration Strategy

- Versioned migrations in `backend/scripts/migrations/`
- Each migration: up/down functions
- Run via CLI: `npm run migrate:up`
- Seed data for roles, permissions, demo org (dev only)

---

*Document Version: 1.0*
