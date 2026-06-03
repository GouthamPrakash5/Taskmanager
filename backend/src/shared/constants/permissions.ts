export const Permissions = {
  // Auth
  AUTH_SESSIONS_MANAGE: 'auth:sessions:manage',
  AUTH_SESSIONS_MANAGE_ALL: 'auth:sessions:manage_all',

  // Users
  USERS_CREATE: 'users:create',
  USERS_READ: 'users:read',
  USERS_READ_OWN: 'users:read:own',
  USERS_UPDATE: 'users:update',
  USERS_UPDATE_OWN: 'users:update:own',
  USERS_DISABLE: 'users:disable',
  USERS_DELETE: 'users:delete',
  USERS_ASSIGN_ROLE: 'users:assign_role',

  // Organization
  DEPARTMENTS_MANAGE: 'departments:manage',
  TEAMS_MANAGE: 'teams:manage',
  TEAMS_READ: 'teams:read',

  // Projects
  PROJECTS_CREATE: 'projects:create',
  PROJECTS_READ_ALL: 'projects:read:all',
  PROJECTS_READ_ASSIGNED: 'projects:read:assigned',
  PROJECTS_UPDATE: 'projects:update',
  PROJECTS_DELETE: 'projects:delete',
  PROJECTS_ASSIGN_MEMBERS: 'projects:assign_members',

  // Sprints
  SPRINTS_CREATE: 'sprints:create',
  SPRINTS_READ: 'sprints:read',
  SPRINTS_UPDATE: 'sprints:update',
  SPRINTS_CLOSE: 'sprints:close',

  // Tasks
  TASKS_CREATE: 'tasks:create',
  TASKS_READ_ALL: 'tasks:read:all',
  TASKS_READ_ASSIGNED: 'tasks:read:assigned',
  TASKS_UPDATE: 'tasks:update',
  TASKS_UPDATE_ASSIGNED: 'tasks:update:assigned',
  TASKS_DELETE: 'tasks:delete',
  TASKS_ASSIGN: 'tasks:assign',
  TASKS_COMMENT: 'tasks:comment',
  TASKS_TIME_LOG: 'tasks:time_log',

  // Tickets
  TICKETS_CREATE: 'tickets:create',
  TICKETS_READ_ALL: 'tickets:read:all',
  TICKETS_READ_OWN: 'tickets:read:own',
  TICKETS_READ_PROJECT: 'tickets:read:project',
  TICKETS_UPDATE: 'tickets:update',
  TICKETS_ASSIGN: 'tickets:assign',
  TICKETS_INTERNAL_NOTES: 'tickets:internal_notes',
  TICKETS_CLOSE: 'tickets:close',

  // HR
  ATTENDANCE_CHECKIN: 'attendance:checkin',
  ATTENDANCE_READ_OWN: 'attendance:read:own',
  ATTENDANCE_READ_ALL: 'attendance:read:all',
  ATTENDANCE_MANAGE: 'attendance:manage',
  ATTENDANCE_REPORT: 'attendance:report',
  LEAVES_CREATE: 'leaves:create',
  LEAVES_READ_OWN: 'leaves:read:own',
  LEAVES_READ_TEAM: 'leaves:read:team',
  LEAVES_READ_ALL: 'leaves:read:all',
  LEAVES_APPROVE: 'leaves:approve',
  SALARY_READ_OWN: 'salary:read:own',
  SALARY_GENERATE: 'salary:generate',
  SALARY_READ_ALL: 'salary:read:all',
  OFFER_LETTERS_MANAGE: 'offer_letters:manage',
  DOCUMENTS_READ_OWN: 'documents:read:own',
  DOCUMENTS_MANAGE: 'documents:manage',

  // Chat
  CHAT_DIRECT: 'chat:direct',
  CHAT_TEAM: 'chat:team',
  CHAT_PROJECT: 'chat:project',
  CHAT_TICKET: 'chat:ticket',

  // Notifications
  NOTIFICATIONS_READ: 'notifications:read',

  // Analytics
  ANALYTICS_ADMIN: 'analytics:admin',
  ANALYTICS_HR: 'analytics:hr',
  ANALYTICS_TEAM_LEAD: 'analytics:team_lead',
  ANALYTICS_MEMBER: 'analytics:member',
  ANALYTICS_CLIENT: 'analytics:client',

  // Workflow
  WORKFLOW_READ: 'workflow:read',
  WORKFLOW_SUBMIT: 'workflow:submit',
  WORKFLOW_APPROVE: 'workflow:approve',
  WORKFLOW_APPROVE_CLIENT: 'workflow:approve:client',

  // Audit & Settings
  AUDIT_READ: 'audit:read',
  SETTINGS_MANAGE: 'settings:manage',
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

export const ALL_PERMISSIONS: Permission[] = Object.values(Permissions);
