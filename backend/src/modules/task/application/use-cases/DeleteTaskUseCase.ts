import { ForbiddenError } from '@/shared/errors';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import { loadAccessibleTaskDetails } from '@/modules/task/application/access/loadAccessibleTask';
import { canDeleteTask } from '@/modules/task/domain/rules/TaskAccess';
import type { TaskRepository } from '@/modules/task/domain/repositories/TaskRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export class DeleteTaskUseCase {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(actor: Actor, taskId: string): Promise<{ id: string }> {
    const details = await loadAccessibleTaskDetails(this.tasks, this.projects, taskId, actor);
    if (!canDeleteTask(actor, details.task.createdById, details.project.createdById)) {
      throw new ForbiddenError('Only the task creator, project creator, or an admin can delete this task');
    }

    await this.tasks.softDelete(taskId, {
      taskId,
      actorId: actor.id,
      action: 'DELETED',
      oldValue: details.task.title,
    });
    return { id: taskId };
  }
}
