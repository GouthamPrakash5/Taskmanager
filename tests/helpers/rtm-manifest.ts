/**
 * RTM REQ-001..REQ-045 implementation map for Playwright coverage reporting.
 * Update flags when features ship; tests skip dimensions marked missing/partial.
 */
export type RtmDimension = 'ui' | 'api' | 'validation' | 'permissions' | 'success' | 'failure';
export type ImplStatus = 'full' | 'partial' | 'missing';

export interface RtmRequirement {
  id: string;
  module: string;
  title: string;
  ui: ImplStatus;
  api: ImplStatus;
  notes?: string;
}

export const RTM_REQUIREMENTS: RtmRequirement[] = [
  { id: 'REQ-001', module: 'User Management', title: 'Create/Edit/Delete/Deactivate Users', ui: 'partial', api: 'full', notes: 'Create, list, detail, deactivate UI' },
  { id: 'REQ-002', module: 'Role Management', title: 'Role Assignment & RBAC', ui: 'partial', api: 'full', notes: 'Roles list page; custom role UI pending' },
  { id: 'REQ-003', module: 'Authentication', title: 'Login, Logout, Password Reset', ui: 'partial', api: 'full', notes: 'Forgot/reset UI missing' },
  { id: 'REQ-004', module: 'Security', title: 'Role-Based Access Control', ui: 'partial', api: 'full' },
  { id: 'REQ-005', module: 'Security', title: 'Two-Factor Authentication', ui: 'missing', api: 'missing' },
  { id: 'REQ-006', module: 'Audit', title: 'Audit Logging', ui: 'missing', api: 'partial', notes: 'Write-only audit; no read API' },
  { id: 'REQ-007', module: 'Project Management', title: 'Create & Configure Projects', ui: 'partial', api: 'full' },
  { id: 'REQ-008', module: 'Project Management', title: 'Assign Team Members & Leads', ui: 'missing', api: 'full' },
  { id: 'REQ-009', module: 'Project Management', title: 'Client Project Linking', ui: 'missing', api: 'partial' },
  { id: 'REQ-010', module: 'Project Management', title: 'Project Status & Progress Tracking', ui: 'missing', api: 'partial' },
  { id: 'REQ-011', module: 'Project Management', title: 'Project Backlog', ui: 'missing', api: 'partial' },
  { id: 'REQ-012', module: 'Sprint Management', title: 'Create Sprint', ui: 'missing', api: 'full' },
  { id: 'REQ-013', module: 'Sprint Management', title: 'Move Tasks Between Backlog & Sprint', ui: 'missing', api: 'partial' },
  { id: 'REQ-014', module: 'Sprint Management', title: 'Sprint Board (Kanban)', ui: 'missing', api: 'full' },
  { id: 'REQ-015', module: 'Sprint Analytics', title: 'Burndown & Progress Metrics', ui: 'missing', api: 'full' },
  { id: 'REQ-016', module: 'Task Management', title: 'Create Task with Mandatory Fields', ui: 'missing', api: 'full' },
  { id: 'REQ-017', module: 'Task Management', title: 'Unique Task IDs', ui: 'partial', api: 'full' },
  { id: 'REQ-018', module: 'Task Management', title: 'Task Assignment & Reassignment', ui: 'missing', api: 'full' },
  { id: 'REQ-019', module: 'Task Management', title: 'Due Date Validation & Overdue Alerts', ui: 'missing', api: 'partial' },
  { id: 'REQ-020', module: 'Task Workflow', title: 'Task Status Workflow', ui: 'missing', api: 'full' },
  { id: 'REQ-021', module: 'Task Collaboration', title: 'Comments & Attachments', ui: 'missing', api: 'partial', notes: 'Comments only' },
  { id: 'REQ-022', module: 'Task Tracking', title: 'My Tasks Dashboard', ui: 'partial', api: 'full' },
  { id: 'REQ-023', module: 'Ticketing', title: 'Create Ticket', ui: 'missing', api: 'full' },
  { id: 'REQ-024', module: 'Ticketing', title: 'Ticket Assignment', ui: 'missing', api: 'full' },
  { id: 'REQ-025', module: 'Ticketing', title: 'Ticket Comments & Attachments', ui: 'missing', api: 'partial' },
  { id: 'REQ-026', module: 'Ticketing', title: 'SLA Tracking', ui: 'missing', api: 'full' },
  { id: 'REQ-027', module: 'Ticketing', title: 'Customer Satisfaction Rating', ui: 'missing', api: 'full' },
  { id: 'REQ-028', module: 'Attendance', title: 'Daily Check-in / Check-out', ui: 'partial', api: 'full' },
  { id: 'REQ-029', module: 'Leave Management', title: 'Leave Application & Approval', ui: 'partial', api: 'full' },
  { id: 'REQ-030', module: 'HR Documents', title: 'Offer Letter Generation', ui: 'missing', api: 'missing' },
  { id: 'REQ-031', module: 'Payroll Documents', title: 'Salary Slip Generation', ui: 'missing', api: 'full' },
  { id: 'REQ-032', module: 'Employee Records', title: 'Employee Profile Management', ui: 'missing', api: 'partial' },
  { id: 'REQ-033', module: 'Notifications', title: 'Real-time Toast Notifications', ui: 'missing', api: 'partial' },
  { id: 'REQ-034', module: 'Notifications', title: 'Notification Center', ui: 'partial', api: 'full' },
  { id: 'REQ-035', module: 'Notifications', title: 'Email Notifications', ui: 'missing', api: 'partial' },
  { id: 'REQ-036', module: 'Ticket Chat', title: 'Ticket-linked Chat', ui: 'missing', api: 'full' },
  { id: 'REQ-037', module: 'Team Chat', title: 'Project Group Chat', ui: 'partial', api: 'full' },
  { id: 'REQ-038', module: 'Direct Messaging', title: 'One-to-One Chat', ui: 'partial', api: 'full' },
  { id: 'REQ-039', module: 'Project Analytics', title: 'Project KPI Dashboard', ui: 'partial', api: 'full' },
  { id: 'REQ-040', module: 'Team Analytics', title: 'Team Performance Metrics', ui: 'partial', api: 'full' },
  { id: 'REQ-041', module: 'Reporting', title: 'Export Reports (PDF/Excel)', ui: 'missing', api: 'missing' },
  { id: 'REQ-042', module: 'Project Workflow', title: 'Client Project Request & Approval', ui: 'missing', api: 'missing' },
  { id: 'REQ-043', module: 'Workflow Engine', title: 'Stage-Based Workflow', ui: 'missing', api: 'full' },
  { id: 'REQ-044', module: 'Approval Management', title: 'Stage Approvals & Rejections', ui: 'missing', api: 'full' },
  { id: 'REQ-045', module: 'Workflow Tracking', title: 'Visual Workflow Tracker', ui: 'missing', api: 'partial' },
];

export function getRequirement(id: string): RtmRequirement | undefined {
  return RTM_REQUIREMENTS.find((r) => r.id === id);
}
