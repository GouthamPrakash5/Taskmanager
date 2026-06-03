export enum UserRole {
  ADMIN = 'admin',
  HR = 'hr',
  TEAM_LEAD = 'team_lead',
  TEAM_MEMBER = 'team_member',
  UIUX_DESIGNER = 'uiux_designer',
  DEVELOPER = 'developer',
  TESTER = 'tester',
  CLIENT = 'client',
}

export enum ProjectStatus {
  PLANNED = 'planned',
  ACTIVE = 'active',
  ON_HOLD = 'on_hold',
  COMPLETED = 'completed',
}

export enum SprintStatus {
  PLANNED = 'planned',
  ACTIVE = 'active',
  COMPLETED = 'completed',
}

export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  BLOCKED = 'blocked',
  IN_REVIEW = 'in_review',
  DONE = 'done',
  REOPENED = 'reopened',
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum TicketStatus {
  NEW = 'new',
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  ON_HOLD = 'on_hold',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
  REOPENED = 'reopened',
}

export enum TicketCategory {
  BUG = 'bug',
  FEATURE = 'feature',
  SUPPORT = 'support',
  INCIDENT = 'incident',
}

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  HALF_DAY = 'half_day',
  WFH = 'wfh',
  HOLIDAY = 'holiday',
}

export enum LeaveStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export enum LeaveType {
  ANNUAL = 'annual',
  SICK = 'sick',
  PERSONAL = 'personal',
  UNPAID = 'unpaid',
}

export enum WorkflowStage {
  INTAKE = 'intake',
  UIUX_DESIGN = 'uiux_design',
  DESIGN_APPROVAL = 'design_approval',
  DEVELOPMENT = 'development',
  TESTING = 'testing',
  FINAL_APPROVAL = 'final_approval',
  RELEASE = 'release',
}

export enum WorkflowStageStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum ChatRoomType {
  DIRECT = 'direct',
  TEAM = 'team',
  PROJECT = 'project',
  TICKET = 'ticket',
}

export enum NotificationChannel {
  IN_APP = 'in_app',
  TOAST = 'toast',
  EMAIL = 'email',
}

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  ACCESS = 'ACCESS',
}

export enum TaskHistoryAction {
  CREATED = 'created',
  STATUS_CHANGED = 'status_changed',
  ASSIGNED = 'assigned',
  UPDATED = 'updated',
  COMMENT_ADDED = 'comment_added',
  TIME_LOGGED = 'time_logged',
  ATTACHMENT_ADDED = 'attachment_added',
  ATTACHMENT_REMOVED = 'attachment_removed',
  RELATED_LINKED = 'related_linked',
  RELATED_UNLINKED = 'related_unlinked',
}

export enum OfferLetterStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
}

export enum DocumentType {
  ID_PROOF = 'id_proof',
  CONTRACT = 'contract',
  CERTIFICATE = 'certificate',
  OTHER = 'other',
}
