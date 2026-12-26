import { loadAccessibleTaskDetails } from '@/modules/task/application/access/loadAccessibleTask';
import { toTaskDetailsDto, type TaskDetailsDto } from '@/modules/task/application/dto/TaskDto';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import type { TaskRepository } from '@/modules/task/domain/repositories/TaskRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export class GetTaskUseCase {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(actor: Actor, taskId: string): Promise<TaskDetailsDto> {
    const details = await loadAccessibleTaskDetails(this.tasks, this.projects, taskId, actor);
    return toTaskDetailsDto(details);
  }
}
