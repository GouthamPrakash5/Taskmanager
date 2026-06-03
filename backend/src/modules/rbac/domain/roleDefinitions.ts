import { UserRole } from '@shared/constants/enums';
import { Permissions, ALL_PERMISSIONS, Permission } from '@shared/constants/permissions';

export interface RoleDefinition {
  slug: UserRole;
  name: string;
  description: string;
  permissions: Permission[];
}

const BASE_EMPLOYEE: Permission[] = [
  Permissions.TEAMS_READ,
  Permissions.PROJECTS_READ_ASSIGNED,
  Permissions.TASKS_CREATE,
  Permissions.TASKS_READ_ASSIGNED,
  Permissions.TASKS_UPDATE_ASSIGNED,
  Permissions.TASKS_COMMENT,
  Permissions.TASKS_TIME_LOG,
  Permissions.TICKETS_CREATE,
  Permissions.TICKETS_READ_PROJECT,
  Permissions.TICKETS_INTERNAL_NOTES,
  Permissions.TICKETS_CLOSE,
  Permissions.ATTENDANCE_CHECKIN,
  Permissions.ATTENDANCE_READ_OWN,
  Permissions.LEAVES_CREATE,
  Permissions.LEAVES_READ_OWN,
  Permissions.SALARY_READ_OWN,
  Permissions.DOCUMENTS_READ_OWN,
  Permissions.CHAT_DIRECT,
  Permissions.CHAT_TEAM,
  Permissions.CHAT_PROJECT,
  Permissions.CHAT_TICKET,
  Permissions.ANALYTICS_MEMBER,
  Permissions.WORKFLOW_SUBMIT,
  Permissions.NOTIFICATIONS_READ,
  Permissions.AUTH_SESSIONS_MANAGE,
  Permissions.USERS_READ_OWN,
  Permissions.USERS_UPDATE_OWN,
];

export const SYSTEM_ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    slug: UserRole.ADMIN,
    name: 'Administrator',
    description: 'Full platform access',
    permissions: ALL_PERMISSIONS,
  },
  {
    slug: UserRole.HR,
    name: 'HR Manager',
    description: 'Human resources and workforce management',
    permissions: [
      Permissions.USERS_READ,
      Permissions.USERS_UPDATE,
      Permissions.DEPARTMENTS_MANAGE,
      Permissions.TEAMS_MANAGE,
      Permissions.TEAMS_READ,
      Permissions.PROJECTS_READ_ALL,
      Permissions.ATTENDANCE_CHECKIN,
      Permissions.ATTENDANCE_READ_OWN,
      Permissions.ATTENDANCE_READ_ALL,
      Permissions.ATTENDANCE_MANAGE,
      Permissions.ATTENDANCE_REPORT,
      Permissions.LEAVES_CREATE,
      Permissions.LEAVES_READ_OWN,
      Permissions.LEAVES_READ_TEAM,
      Permissions.LEAVES_READ_ALL,
      Permissions.LEAVES_APPROVE,
      Permissions.SALARY_READ_OWN,
      Permissions.SALARY_GENERATE,
      Permissions.SALARY_READ_ALL,
      Permissions.OFFER_LETTERS_MANAGE,
      Permissions.DOCUMENTS_READ_OWN,
      Permissions.DOCUMENTS_MANAGE,
      Permissions.CHAT_DIRECT,
      Permissions.CHAT_TEAM,
      Permissions.ANALYTICS_HR,
      Permissions.NOTIFICATIONS_READ,
      Permissions.AUTH_SESSIONS_MANAGE,
    ],
  },
  {
    slug: UserRole.TEAM_LEAD,
    name: 'Team Lead',
    description: 'Team and project leadership',
    permissions: [
      Permissions.USERS_READ,
      Permissions.TEAMS_MANAGE,
      Permissions.TEAMS_READ,
      Permissions.PROJECTS_CREATE,
      Permissions.PROJECTS_READ_ALL,
      Permissions.PROJECTS_READ_ASSIGNED,
      Permissions.PROJECTS_UPDATE,
      Permissions.PROJECTS_ASSIGN_MEMBERS,
      Permissions.SPRINTS_CREATE,
      Permissions.SPRINTS_READ,
      Permissions.SPRINTS_UPDATE,
      Permissions.SPRINTS_CLOSE,
      Permissions.TASKS_CREATE,
      Permissions.TASKS_READ_ALL,
      Permissions.TASKS_READ_ASSIGNED,
      Permissions.TASKS_UPDATE,
      Permissions.TASKS_UPDATE_ASSIGNED,
      Permissions.TASKS_DELETE,
      Permissions.TASKS_ASSIGN,
      Permissions.TASKS_COMMENT,
      Permissions.TASKS_TIME_LOG,
      Permissions.TICKETS_CREATE,
      Permissions.TICKETS_READ_ALL,
      Permissions.TICKETS_READ_PROJECT,
      Permissions.TICKETS_UPDATE,
      Permissions.TICKETS_ASSIGN,
      Permissions.TICKETS_INTERNAL_NOTES,
      Permissions.TICKETS_CLOSE,
      Permissions.ATTENDANCE_CHECKIN,
      Permissions.ATTENDANCE_READ_OWN,
      Permissions.ATTENDANCE_READ_ALL,
      Permissions.LEAVES_CREATE,
      Permissions.LEAVES_READ_OWN,
      Permissions.LEAVES_READ_TEAM,
      Permissions.LEAVES_APPROVE,
      Permissions.SALARY_READ_OWN,
      Permissions.DOCUMENTS_READ_OWN,
      Permissions.CHAT_DIRECT,
      Permissions.CHAT_TEAM,
      Permissions.CHAT_PROJECT,
      Permissions.CHAT_TICKET,
      Permissions.ANALYTICS_TEAM_LEAD,
      Permissions.WORKFLOW_READ,
      Permissions.WORKFLOW_SUBMIT,
      Permissions.WORKFLOW_APPROVE,
      Permissions.NOTIFICATIONS_READ,
      Permissions.AUTH_SESSIONS_MANAGE,
    ],
  },
  {
    slug: UserRole.TEAM_MEMBER,
    name: 'Team Member',
    description: 'Standard team member access',
    permissions: [...BASE_EMPLOYEE, Permissions.USERS_READ],
  },
  {
    slug: UserRole.UIUX_DESIGNER,
    name: 'UI/UX Designer',
    description: 'Design team member with workflow approval access',
    permissions: [
      ...BASE_EMPLOYEE,
      Permissions.USERS_READ,
      Permissions.WORKFLOW_READ,
      Permissions.WORKFLOW_APPROVE,
    ],
  },
  {
    slug: UserRole.DEVELOPER,
    name: 'Developer',
    description: 'Development team member',
    permissions: [...BASE_EMPLOYEE, Permissions.USERS_READ, Permissions.WORKFLOW_READ],
  },
  {
    slug: UserRole.TESTER,
    name: 'Tester',
    description: 'QA team member with testing workflow approval',
    permissions: [
      ...BASE_EMPLOYEE,
      Permissions.USERS_READ,
      Permissions.WORKFLOW_READ,
      Permissions.WORKFLOW_APPROVE,
    ],
  },
  {
    slug: UserRole.CLIENT,
    name: 'Client',
    description: 'External client portal access',
    permissions: [
      Permissions.PROJECTS_READ_ASSIGNED,
      Permissions.TICKETS_CREATE,
      Permissions.TICKETS_READ_OWN,
      Permissions.CHAT_DIRECT,
      Permissions.CHAT_PROJECT,
      Permissions.CHAT_TICKET,
      Permissions.ANALYTICS_CLIENT,
      Permissions.WORKFLOW_READ,
      Permissions.WORKFLOW_APPROVE_CLIENT,
      Permissions.NOTIFICATIONS_READ,
      Permissions.AUTH_SESSIONS_MANAGE,
    ],
  },
];

export function getRoleDefinition(slug: UserRole): RoleDefinition | undefined {
  return SYSTEM_ROLE_DEFINITIONS.find((r) => r.slug === slug);
}

export const PERMISSION_CATALOG: { slug: Permission; name: string; module: string; description: string }[] =
  ALL_PERMISSIONS.map((slug) => {
    const [module, ...rest] = slug.split(':');
    const action = rest.join(':');
    return {
      slug,
      name: action.replace(/:/g, ' ').replace(/_/g, ' '),
      module,
      description: `Allows ${action.replace(/:/g, ' ')} on ${module}`,
    };
  });
