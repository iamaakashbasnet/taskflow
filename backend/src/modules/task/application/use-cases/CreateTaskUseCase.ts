import { ValidationError } from '@/shared/errors';
import { loadAccessibleProject } from '@/modules/project/application/access/loadAccessibleProject';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import { toTaskDetailsDto, type TaskDetailsDto } from '@/modules/task/application/dto/TaskDto';
import { assignmentEvent } from '@/modules/task/application/events/assignmentEvent';
import type { TaskPriority, TaskStatus } from '@/modules/task/domain/entities/Task';
import type { TaskRepository } from '@/modules/task/domain/repositories/TaskRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export class CreateTaskUseCase {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(actor: Actor, projectId: string, input: CreateTaskInput): Promise<TaskDetailsDto> {
    await loadAccessibleProject(this.projects, projectId, actor);

    const assigneeId = input.assigneeId ?? null;
    if (assigneeId) {
      await assertProjectMember(this.projects, projectId, assigneeId);
    }

    const title = input.title.trim();
    const details = await this.tasks.create(
      {
        projectId,
        title,
        description: normalizeText(input.description),
        status: input.status ?? 'TODO',
        priority: input.priority ?? 'MEDIUM',
        dueDate: input.dueDate ?? null,
        assigneeId,
        createdById: actor.id,
      },
      [
        {
          taskId: '',
          actorId: actor.id,
          action: 'CREATED',
          newValue: title,
        },
        ...(assigneeId
          ? [
              {
                taskId: '',
                actorId: actor.id,
                action: 'ASSIGNED' as const,
                fieldName: 'assigneeId',
                oldValue: null,
                newValue: assigneeId,
              },
            ]
          : []),
      ],
      assigneeId
        ? [
            assignmentEvent({
              projectId,
              assigneeId,
              actorId: actor.id,
              taskTitle: title,
            }),
          ]
        : [],
    );

    return toTaskDetailsDto(details);
  }
}

export async function assertProjectMember(
  projects: ProjectRepository,
  projectId: string,
  userId: string,
): Promise<void> {
  const isMember = await projects.isMember(projectId, userId);
  if (!isMember) {
    throw new ValidationError('Assignee must be a member of the project');
  }
}

export function normalizeText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}
