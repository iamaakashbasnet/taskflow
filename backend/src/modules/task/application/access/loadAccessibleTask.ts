import { ForbiddenError, NotFoundError } from '@/shared/errors';
import { canAccessProject } from '@/modules/project/domain/rules/ProjectAccess';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import type { TaskDetails } from '@/modules/task/domain/repositories/TaskRepository';
import type { TaskRepository } from '@/modules/task/domain/repositories/TaskRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export async function loadAccessibleTaskDetails(
  tasks: TaskRepository,
  projects: ProjectRepository,
  taskId: string,
  actor: Actor,
): Promise<TaskDetails> {
  const details = await tasks.findDetailsById(taskId);
  if (!details) {
    throw new NotFoundError('Task not found');
  }

  const isMember =
    actor.role === 'ADMIN' ? true : await projects.isMember(details.task.projectId, actor.id);
  if (!canAccessProject(actor, isMember)) {
    throw new ForbiddenError('You do not have access to this task');
  }
  return details;
}
