import { ForbiddenError, NotFoundError, ValidationError } from '@/shared/errors';
import { loadAccessibleProject } from '@/modules/project/application/access/loadAccessibleProject';
import {
  toProjectMemberDto,
  type ProjectMemberDto,
} from '@/modules/project/application/dto/ProjectDto';
import { canManageProject } from '@/modules/project/domain/rules/ProjectAccess';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import { normalizeEmail, type Actor } from '@/modules/user/domain/entities/User';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';

export interface AddProjectMemberInput {
  userId?: string;
  email?: string;
}

export class AddProjectMemberUseCase {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(
    actor: Actor,
    projectId: string,
    input: AddProjectMemberInput,
  ): Promise<ProjectMemberDto> {
    const project = await loadAccessibleProject(this.projects, projectId, actor);
    if (!canManageProject(actor, project.createdById)) {
      throw new ForbiddenError('Only the project creator or an admin can manage members');
    }

    const user = await this.resolveUser(input);
    const member = await this.projects.addMember(projectId, user.id);
    return toProjectMemberDto(member);
  }

  private async resolveUser(input: AddProjectMemberInput) {
    if (input.userId) {
      const user = await this.users.findById(input.userId);
      if (!user) {
        throw new NotFoundError('User not found');
      }
      return user;
    }

    if (input.email) {
      const user = await this.users.findByEmail(normalizeEmail(input.email));
      if (!user) {
        throw new NotFoundError('User not found');
      }
      return user;
    }

    throw new ValidationError('Provide a userId or email to add a member');
  }
}
