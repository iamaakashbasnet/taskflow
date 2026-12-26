import type { TaskActivity } from '@/modules/activity/domain/entities/TaskActivity';
import type { Task, TaskPriority, TaskStatus } from '@/modules/task/domain/entities/Task';
import type {
  DashboardSnapshot,
  TaskAssignee,
  TaskDetails,
  TaskListItem,
  TaskProjectSummary,
} from '@/modules/task/domain/repositories/TaskRepository';

export interface TaskDto {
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

export interface TaskActivityDto {
  id: string;
  taskId: string;
  actorId: string;
  actorName: string;
  action: TaskActivity['action'];
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface TaskDetailsDto extends TaskDto {
  project: TaskProjectSummary;
  activities: TaskActivityDto[];
}

export interface PaginatedTasksDto {
  items: TaskDto[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardDto {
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

export function toTaskDto(task: Task, assignee: TaskAssignee | null): TaskDto {
  return {
    id: task.id,
    projectId: task.projectId,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    assigneeId: task.assigneeId,
    createdById: task.createdById,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    assignee,
  };
}

export function toTaskListItemDto(item: TaskListItem): TaskDto {
  return toTaskDto(item.task, item.assignee);
}

export function toTaskDetailsDto(details: TaskDetails): TaskDetailsDto {
  return {
    ...toTaskDto(details.task, details.assignee),
    project: details.project,
    activities: details.activities.map((activity) => ({
      id: activity.id,
      taskId: activity.taskId,
      actorId: activity.actorId,
      actorName: activity.actorName,
      action: activity.action,
      fieldName: activity.fieldName,
      oldValue: activity.oldValue,
      newValue: activity.newValue,
      createdAt: activity.createdAt.toISOString(),
    })),
  };
}

export function toDashboardDto(snapshot: DashboardSnapshot): DashboardDto {
  return {
    projectCount: snapshot.projectCount,
    taskCount: snapshot.taskCount,
    tasksByStatus: snapshot.tasksByStatus,
    assignedToMe: snapshot.assignedToMe,
    overdue: snapshot.overdue,
    recentProjects: snapshot.recentProjects.map((project) => ({
      ...project,
      updatedAt: project.updatedAt.toISOString(),
    })),
    recentlyUpdatedTasks: snapshot.recentlyUpdatedTasks.map((task) => ({
      ...task,
      updatedAt: task.updatedAt.toISOString(),
    })),
  };
}
