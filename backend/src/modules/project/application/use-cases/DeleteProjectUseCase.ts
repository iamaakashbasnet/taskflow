import { ForbiddenError } from '@/shared/errors';
import { loadAccessibleProject } from '@/modules/project/application/access/loadAccessibleProject';
import { canManageProject } from '@/modules/project/domain/rules/ProjectAccess';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export class DeleteProjectUseCase {
  constructor(private readonly projects: ProjectRepository) {}

  async execute(actor: Actor, projectId: string): Promise<{ id: string }> {
    const project = await loadAccessibleProject(this.projects, projectId, actor);
    if (!canManageProject(actor, project.createdById)) {
      throw new ForbiddenError('Only the project creator or an admin can delete this project');
    }

    await this.projects.softDelete(projectId);
    return { id: projectId };
  }
}
