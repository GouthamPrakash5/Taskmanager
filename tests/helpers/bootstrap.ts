import type { ApiClient, AuthSession } from './api';

export interface ProjectContext {
  projectId: string;
  sprintId?: string;
  taskId?: string;
}

export async function createProject(
  api: ApiClient,
  admin: AuthSession,
  name = `RTM Project ${Date.now()}`,
): Promise<ProjectContext> {
  const res = await api.json<{ id: string }>('POST', '/projects', {
    token: admin.accessToken,
    body: { name, teamLeadId: admin.user.id },
    expectStatus: 201,
  });
  return { projectId: (res.body.data as { id: string }).id };
}

export async function createSprint(
  api: ApiClient,
  admin: AuthSession,
  projectId: string,
): Promise<string> {
  const res = await api.json<{ id: string }>('POST', `/projects/${projectId}/sprints`, {
    token: admin.accessToken,
    body: { name: 'Sprint 1', startDate: '2026-06-01', endDate: '2026-06-14' },
    expectStatus: 201,
  });
  const sprintId = (res.body.data as { id: string }).id;
  await api.json('POST', `/sprints/${sprintId}/activate`, {
    token: admin.accessToken,
    expectStatus: 200,
  });
  return sprintId;
}

export async function createTask(
  api: ApiClient,
  admin: AuthSession,
  projectId: string,
  sprintId?: string,
): Promise<{ taskId: string; humanId: string }> {
  const res = await api.json<{ id: string; taskId: string }>('POST', '/tasks', {
    token: admin.accessToken,
    body: {
      title: 'RTM Task',
      projectId,
      sprintId,
      assigneeId: admin.user.id,
      storyPoints: 3,
      priority: 'medium',
    },
    expectStatus: 201,
  });
  const data = res.body.data as { id: string; taskId: string };
  return { taskId: data.id, humanId: data.taskId };
}
