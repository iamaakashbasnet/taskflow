export type UserRole = 'ADMIN' | 'MEMBER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
  tokenType: 'Bearer';
  expiresInSeconds: number;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  joinedAt: string;
}

export interface ProjectDetails extends Project {
  members: ProjectMember[];
}

export interface TaskAssignee {
  id: string;
  name: string;
  email: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignee: TaskAssignee | null;
}

export interface TaskActivity {
  id: string;
  taskId: string;
  actorId: string;
  actorName: string;
  action: string;
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface TaskDetails extends Task {
  project: { id: string; name: string; createdById: string };
  activities: TaskActivity[];
}

export interface Dashboard {
  projectCount: number;
  taskCount: number;
  tasksByStatus: Record<TaskStatus, number>;
  assignedToMe: number;
  overdue: number;
  recentProjects: Array<{ id: string; name: string; updatedAt: string }>;
  recentlyUpdatedTasks: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    projectId: string;
    projectName: string;
    updatedAt: string;
  }>;
}

export interface NotificationItem {
  id: string;
  type: 'TASK_ASSIGNED' | 'TASK_DUE';
  title: string;
  message: string;
  taskId: string | null;
  readAt: string | null;
  createdAt: string;
}
