import {
  toProjectDetailsDto,
  type ProjectDetailsDto,
} from '@/modules/project/application/dto/ProjectDto';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export interface CreateProjectInput {
  name: string;
  description?: string | null;
}

export class CreateProjectUseCase {
  constructor(private readonly projects: ProjectRepository) {}

  async execute(actor: Actor, input: CreateProjectInput): Promise<ProjectDetailsDto> {
    const details = await this.projects.createWithCreator({
      name: input.name.trim(),
      description: normalizeDescription(input.description),
      createdById: actor.id,
    });
    return toProjectDetailsDto(details);
  }
}

function normalizeDescription(description: string | null | undefined): string | null {
  if (description === undefined || description === null) {
    return null;
  }
  const trimmed = description.trim();
  return trimmed.length === 0 ? null : trimmed;
}
