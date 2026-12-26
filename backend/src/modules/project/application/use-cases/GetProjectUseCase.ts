import { loadAccessibleProjectDetails } from '@/modules/project/application/access/loadAccessibleProject';
import {
  toProjectDetailsDto,
  type ProjectDetailsDto,
} from '@/modules/project/application/dto/ProjectDto';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export class GetProjectUseCase {
  constructor(private readonly projects: ProjectRepository) {}

  async execute(actor: Actor, projectId: string): Promise<ProjectDetailsDto> {
    const details = await loadAccessibleProjectDetails(this.projects, projectId, actor);
    return toProjectDetailsDto(details);
  }
}
