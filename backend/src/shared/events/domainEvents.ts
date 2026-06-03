export enum DomainEventType {
  USER_CREATED = 'user.created',
  USER_ROLE_CHANGED = 'user.role_changed',
  PROJECT_CREATED = 'project.created',
  PROJECT_STATUS_CHANGED = 'project.status_changed',
  SPRINT_STARTED = 'sprint.started',
  SPRINT_CLOSED = 'sprint.closed',
  TASK_CREATED = 'task.created',
  TASK_ASSIGNED = 'task.assigned',
  TASK_STATUS_CHANGED = 'task.status_changed',
  TASK_OVERDUE = 'task.overdue',
  TICKET_CREATED = 'ticket.created',
  TICKET_ASSIGNED = 'ticket.assigned',
  LEAVE_SUBMITTED = 'leave.submitted',
  LEAVE_APPROVED = 'leave.approved',
  LEAVE_REJECTED = 'leave.rejected',
  SALARY_SLIP_GENERATED = 'salary_slip.generated',
  WORKFLOW_SUBMITTED = 'workflow.stage_submitted',
  WORKFLOW_APPROVED = 'workflow.approved',
  WORKFLOW_REJECTED = 'workflow.rejected',
  CHAT_MESSAGE_SENT = 'chat.message_sent',
}

export interface DomainEvent<T = Record<string, unknown>> {
  type: DomainEventType;
  organizationId: string;
  actorId?: string;
  payload: T;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export function createDomainEvent<T>(
  type: DomainEventType,
  organizationId: string,
  payload: T,
  actorId?: string,
  metadata?: Record<string, unknown>,
): DomainEvent<T> {
  return {
    type,
    organizationId,
    actorId,
    payload,
    timestamp: new Date(),
    metadata,
  };
}
