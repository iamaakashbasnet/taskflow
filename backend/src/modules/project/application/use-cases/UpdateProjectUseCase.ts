import { ForbiddenError } from '@/shared/errors';
import { loadAccessibleProject } from '@/modules/project/application/access/loadAccessibleProject';
import { toProjectDto, type ProjectDto } from '@/modules/project/application/dto/ProjectDto';
import { canManageProject } from '@/modules/project/domain/rules/ProjectAccess';
import type {
  ProjectRepository,
  UpdateProjectInput,
} from '@/modules/project/domain/repositories/ProjectRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export interface UpdateProjectRequestInput {
  name?: string;
  description?: string | null;
}

export class UpdateProjectUseCase {
  constructor(private readonly projects: ProjectRepository) {}

  async execute(
    actor: Actor,
    projectId: string,
    input: UpdateProjectRequestInput,
  ): Promise<ProjectDto> {
    const project = await loadAccessibleProject(this.projects, projectId, actor);
    if (!canManageProject(actor, project.createdById)) {
      throw new ForbiddenError('Only the project creator or an admin can update this project');
    }

    const changes: UpdateProjectInput = {};
    if (input.name !== undefined) {
      changes.name = input.name.trim();
    }
    if (input.description !== undefined) {
      const trimmed = input.description?.trim() ?? '';
      changes.description = trimmed.length === 0 ? null : trimmed;
    }

    if (changes.name === undefined && changes.description === undefined) {
      return toProjectDto(project);
    }

    const updated = await this.projects.update(projectId, changes);
    return toProjectDto(updated);
  }
}
