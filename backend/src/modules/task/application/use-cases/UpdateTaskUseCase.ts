import type { NewTaskActivity } from '@/modules/activity/domain/entities/TaskActivity';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import { loadAccessibleTaskDetails } from '@/modules/task/application/access/loadAccessibleTask';
import { toTaskDetailsDto, type TaskDetailsDto } from '@/modules/task/application/dto/TaskDto';
import { assignmentEvent } from '@/modules/task/application/events/assignmentEvent';
import {
  assertProjectMember,
  normalizeText,
} from '@/modules/task/application/use-cases/CreateTaskUseCase';
import type { TaskPriority, TaskStatus } from '@/modules/task/domain/entities/Task';
import type {
  OutboxEventInput,
  TaskRepository,
  UpdateTaskRecord,
} from '@/modules/task/domain/repositories/TaskRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export class UpdateTaskUseCase {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(actor: Actor, taskId: string, input: UpdateTaskInput): Promise<TaskDetailsDto> {
    const current = await loadAccessibleTaskDetails(this.tasks, this.projects, taskId, actor);
    const changes: UpdateTaskRecord = {};
    const activities: NewTaskActivity[] = [];
    const events: OutboxEventInput[] = [];

    if (input.title !== undefined) {
      const title = input.title.trim();
      if (title !== current.task.title) {
        changes.title = title;
        activities.push(detailChange(taskId, actor.id, 'title', current.task.title, title));
      }
    }

    if (input.description !== undefined) {
      const description = normalizeText(input.description);
      if (description !== current.task.description) {
        changes.description = description;
        activities.push(
          detailChange(taskId, actor.id, 'description', current.task.description, description),
        );
      }
    }

    if (input.dueDate !== undefined && input.dueDate !== current.task.dueDate) {
      changes.dueDate = input.dueDate;
      activities.push(detailChange(taskId, actor.id, 'dueDate', current.task.dueDate, input.dueDate));
    }

    if (input.status !== undefined && input.status !== current.task.status) {
      changes.status = input.status;
      activities.push({
        taskId,
        actorId: actor.id,
        action: 'STATUS_CHANGED',
        fieldName: 'status',
        oldValue: current.task.status,
        newValue: input.status,
      });
    }

    if (input.priority !== undefined && input.priority !== current.task.priority) {
      changes.priority = input.priority;
      activities.push({
        taskId,
        actorId: actor.id,
        action: 'PRIORITY_CHANGED',
        fieldName: 'priority',
        oldValue: current.task.priority,
        newValue: input.priority,
      });
    }

    if (input.assigneeId !== undefined && input.assigneeId !== current.task.assigneeId) {
      if (input.assigneeId) {
        await assertProjectMember(this.projects, current.task.projectId, input.assigneeId);
      }
      changes.assigneeId = input.assigneeId;
      activities.push({
        taskId,
        actorId: actor.id,
        action: input.assigneeId ? 'ASSIGNED' : 'UNASSIGNED',
        fieldName: 'assigneeId',
        oldValue: current.task.assigneeId,
        newValue: input.assigneeId,
      });
      if (input.assigneeId) {
        events.push(
          assignmentEvent({
            taskId,
            projectId: current.task.projectId,
            assigneeId: input.assigneeId,
            actorId: actor.id,
            taskTitle: changes.title ?? current.task.title,
          }),
        );
      }
    }

    if (Object.keys(changes).length === 0) {
      return toTaskDetailsDto(current);
    }

    const updated = await this.tasks.update(taskId, changes, activities, events);
    return toTaskDetailsDto(updated);
  }
}

function detailChange(
  taskId: string,
  actorId: string,
  fieldName: string,
  oldValue: string | null,
  newValue: string | null,
): NewTaskActivity {
  return {
    taskId,
    actorId,
    action: 'DETAILS_UPDATED',
    fieldName,
    oldValue,
    newValue,
  };
}
