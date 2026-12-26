import { loadAccessibleProject } from '@/modules/project/application/access/loadAccessibleProject';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import {
  toTaskListItemDto,
  type PaginatedTasksDto,
} from '@/modules/task/application/dto/TaskDto';
import type { TaskPriority, TaskStatus } from '@/modules/task/domain/entities/Task';
import type { TaskRepository } from '@/modules/task/domain/repositories/TaskRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export interface ListProjectTasksInput {
  page: number;
  pageSize: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  unassigned?: boolean;
}

export class ListProjectTasksUseCase {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(
    actor: Actor,
    projectId: string,
    input: ListProjectTasksInput,
  ): Promise<PaginatedTasksDto> {
    await loadAccessibleProject(this.projects, projectId, actor);

    const result = await this.tasks.listByProject({
      projectId,
      status: input.status,
      priority: input.priority,
      assigneeId: input.unassigned ? null : input.assigneeId,
      limit: input.pageSize,
      offset: (input.page - 1) * input.pageSize,
    });

    return {
      items: result.items.map(toTaskListItemDto),
      pagination: {
        page: input.page,
        pageSize: input.pageSize,
        total: result.total,
        totalPages: result.total === 0 ? 0 : Math.ceil(result.total / input.pageSize),
      },
    };
  }
}
