import type { NewTaskActivity, TaskActivity } from '@/modules/activity/domain/entities/TaskActivity';
import type { Task, TaskPriority, TaskStatus } from '@/modules/task/domain/entities/Task';

export interface TaskAssignee {
  id: string;
  name: string;
  email: string;
}

export interface TaskProjectSummary {
  id: string;
  name: string;
  createdById: string;
}

export interface TaskDetails {
  task: Task;
  assignee: TaskAssignee | null;
  project: TaskProjectSummary;
  activities: TaskActivity[];
}

export interface TaskListItem {
  task: Task;
  assignee: TaskAssignee | null;
}

export interface CreateTaskRecord {
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
  createdById: string;
}

export interface UpdateTaskRecord {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export interface OutboxEventInput {
  eventType: string;
  payload: Record<string, unknown>;
}

export interface ListTasksQuery {
  projectId: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string | null;
  limit: number;
  offset: number;
}

export interface TaskListResult {
  items: TaskListItem[];
  total: number;
}

export interface DashboardSnapshot {
  projectCount: number;
  taskCount: number;
  tasksByStatus: Record<TaskStatus, number>;
  assignedToMe: number;
  overdue: number;
  recentProjects: Array<{ id: string; name: string; updatedAt: Date }>;
  recentlyUpdatedTasks: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    projectId: string;
    projectName: string;
    updatedAt: Date;
  }>;
}

export interface TaskRepository {
  create(
    input: CreateTaskRecord,
    activities: NewTaskActivity[],
    events: OutboxEventInput[],
  ): Promise<TaskDetails>;
  findById(id: string): Promise<Task | null>;
  findDetailsById(id: string): Promise<TaskDetails | null>;
  listByProject(query: ListTasksQuery): Promise<TaskListResult>;
  update(
    id: string,
    changes: UpdateTaskRecord,
    activities: NewTaskActivity[],
    events: OutboxEventInput[],
  ): Promise<TaskDetails>;
  softDelete(id: string, activity: NewTaskActivity): Promise<void>;
  getDashboard(actorId: string, isAdmin: boolean): Promise<DashboardSnapshot>;
}
