import { ForbiddenError, NotFoundError } from '@/shared/errors';
import { canAccessProject } from '@/modules/project/domain/rules/ProjectAccess';
import type { Project } from '@/modules/project/domain/entities/Project';
import type {
  ProjectDetails,
  ProjectRepository,
} from '@/modules/project/domain/repositories/ProjectRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export async function loadAccessibleProject(
  projects: ProjectRepository,
  projectId: string,
  actor: Actor,
): Promise<Project> {
  const project = await projects.findById(projectId);
  if (!project) {
    throw new NotFoundError('Project not found');
  }

  const isMember = actor.role === 'ADMIN' ? true : await projects.isMember(projectId, actor.id);
  if (!canAccessProject(actor, isMember)) {
    throw new ForbiddenError('You do not have access to this project');
  }
  return project;
}

export async function loadAccessibleProjectDetails(
  projects: ProjectRepository,
  projectId: string,
  actor: Actor,
): Promise<ProjectDetails> {
  const details = await projects.findDetailsById(projectId);
  if (!details) {
    throw new NotFoundError('Project not found');
  }

  const isMember = details.members.some((member) => member.userId === actor.id);
  if (!canAccessProject(actor, isMember)) {
    throw new ForbiddenError('You do not have access to this project');
  }
  return details;
}
