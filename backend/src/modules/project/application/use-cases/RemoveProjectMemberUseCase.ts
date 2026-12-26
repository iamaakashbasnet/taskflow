import { ForbiddenError, ValidationError } from '@/shared/errors';
import { loadAccessibleProject } from '@/modules/project/application/access/loadAccessibleProject';
import { canManageProject } from '@/modules/project/domain/rules/ProjectAccess';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export class RemoveProjectMemberUseCase {
  constructor(private readonly projects: ProjectRepository) {}

  async execute(
    actor: Actor,
    projectId: string,
    userId: string,
  ): Promise<{ projectId: string; userId: string }> {
    const project = await loadAccessibleProject(this.projects, projectId, actor);
    if (!canManageProject(actor, project.createdById)) {
      throw new ForbiddenError('Only the project creator or an admin can manage members');
    }
    if (userId === project.createdById) {
      throw new ValidationError('The project creator cannot be removed from the project');
    }

    await this.projects.removeMember(projectId, userId, actor.id);
    return { projectId, userId };
  }
}
