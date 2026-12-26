import { apiRequest } from '@/lib/api';
import type {
  Dashboard,
  NotificationItem,
  Pagination,
  Project,
  ProjectDetails,
  ProjectMember,
  Task,
  TaskDetails,
  TaskPriority,
  TaskStatus,
} from '@/types';

export function getDashboard(token: string): Promise<Dashboard> {
  return apiRequest<Dashboard>('/dashboard', { token });
}

export function listProjects(
  token: string,
  query: { page?: number; search?: string } = {},
): Promise<{ items: Project[]; pagination: Pagination }> {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.search) params.set('search', query.search);
  const suffix = params.size > 0 ? `?${params.toString()}` : '';
  return apiRequest(`/projects${suffix}`, { token });
}

export function createProject(
  token: string,
  body: { name: string; description?: string },
): Promise<ProjectDetails> {
  return apiRequest('/projects', { method: 'POST', body, token });
}

export function getProject(token: string, projectId: string): Promise<ProjectDetails> {
  return apiRequest(`/projects/${projectId}`, { token });
}

export function updateProject(
  token: string,
  projectId: string,
  body: { name?: string; description?: string | null },
): Promise<Project> {
  return apiRequest(`/projects/${projectId}`, { method: 'PATCH', body, token });
}

export function deleteProject(token: string, projectId: string): Promise<{ id: string }> {
  return apiRequest(`/projects/${projectId}`, { method: 'DELETE', token });
}

export function addProjectMember(
  token: string,
  projectId: string,
  email: string,
): Promise<ProjectMember> {
  return apiRequest(`/projects/${projectId}/members`, {
    method: 'POST',
    body: { email },
    token,
  });
}

export function removeProjectMember(
  token: string,
  projectId: string,
  userId: string,
): Promise<{ projectId: string; userId: string }> {
  return apiRequest(`/projects/${projectId}/members/${userId}`, { method: 'DELETE', token });
}

export function listProjectTasks(
  token: string,
  projectId: string,
  query: {
    status?: TaskStatus | '';
    priority?: TaskPriority | '';
    assigneeId?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<{ items: Task[]; pagination: Pagination }> {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.priority) params.set('priority', query.priority);
  if (query.assigneeId) params.set('assigneeId', query.assigneeId);
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));
  const suffix = params.size > 0 ? `?${params.toString()}` : '';
  return apiRequest(`/projects/${projectId}/tasks${suffix}`, { token });
}

export async function listAllProjectTasks(
  token: string,
  projectId: string,
  query: { status?: TaskStatus | ''; priority?: TaskPriority | ''; assigneeId?: string } = {},
): Promise<Task[]> {
  const items: Task[] = [];
  let page = 1;

  for (;;) {
    const result = await listProjectTasks(token, projectId, { ...query, page, pageSize: 100 });
    items.push(...result.items);
    if (result.pagination.totalPages === 0 || page >= result.pagination.totalPages) {
      break;
    }
    page += 1;
  }

  return items;
}

export function createTask(
  token: string,
  projectId: string,
  body: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    dueDate?: string | null;
    assigneeId?: string | null;
  },
): Promise<TaskDetails> {
  return apiRequest(`/projects/${projectId}/tasks`, { method: 'POST', body, token });
}

export function getTask(token: string, taskId: string): Promise<TaskDetails> {
  return apiRequest(`/tasks/${taskId}`, { token });
}

export function updateTask(
  token: string,
  taskId: string,
  body: {
    title?: string;
    description?: string | null;
    status?: TaskStatus;
    priority?: TaskPriority;
    dueDate?: string | null;
    assigneeId?: string | null;
  },
): Promise<TaskDetails> {
  return apiRequest(`/tasks/${taskId}`, { method: 'PATCH', body, token });
}

export function deleteTask(token: string, taskId: string): Promise<{ id: string }> {
  return apiRequest(`/tasks/${taskId}`, { method: 'DELETE', token });
}

export function listNotifications(token: string): Promise<NotificationItem[]> {
  return apiRequest('/notifications', { token });
}

export function markNotificationRead(token: string, notificationId: string): Promise<NotificationItem> {
  return apiRequest(`/notifications/${notificationId}/read`, { method: 'PATCH', token });
}
