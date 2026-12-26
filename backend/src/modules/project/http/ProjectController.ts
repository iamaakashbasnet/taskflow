import type { Request, Response } from 'express';
import { getAuthenticatedActor } from '@/modules/auth/http/AuthMiddleware';
import type { AddProjectMemberUseCase } from '@/modules/project/application/use-cases/AddProjectMemberUseCase';
import type { CreateProjectUseCase } from '@/modules/project/application/use-cases/CreateProjectUseCase';
import type { DeleteProjectUseCase } from '@/modules/project/application/use-cases/DeleteProjectUseCase';
import type { GetProjectUseCase } from '@/modules/project/application/use-cases/GetProjectUseCase';
import type { ListProjectsUseCase } from '@/modules/project/application/use-cases/ListProjectsUseCase';
import type { RemoveProjectMemberUseCase } from '@/modules/project/application/use-cases/RemoveProjectMemberUseCase';
import type { UpdateProjectUseCase } from '@/modules/project/application/use-cases/UpdateProjectUseCase';
import type {
  AddProjectMemberRequest,
  CreateProjectRequest,
  ListProjectsQuery,
  ProjectIdParams,
  ProjectMemberParams,
  UpdateProjectRequest,
} from '@/modules/project/http/ProjectSchemas';
import { sendSuccess } from '@/shared/http/response';
import { validated } from '@/shared/http/validate';

export class ProjectController {
  constructor(
    private readonly createProject: CreateProjectUseCase,
    private readonly listProjects: ListProjectsUseCase,
    private readonly getProject: GetProjectUseCase,
    private readonly updateProject: UpdateProjectUseCase,
    private readonly deleteProject: DeleteProjectUseCase,
    private readonly addProjectMember: AddProjectMemberUseCase,
    private readonly removeProjectMember: RemoveProjectMemberUseCase,
  ) {}

  create = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const body = validated<CreateProjectRequest>(response, 'body');
    const project = await this.createProject.execute(actor, body);
    sendSuccess(response, project, 201);
  };

  list = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const query = validated<ListProjectsQuery>(response, 'query');
    const result = await this.listProjects.execute(actor, query);
    sendSuccess(response, result);
  };

  getById = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<ProjectIdParams>(response, 'params');
    const project = await this.getProject.execute(actor, params.projectId);
    sendSuccess(response, project);
  };

  update = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<ProjectIdParams>(response, 'params');
    const body = validated<UpdateProjectRequest>(response, 'body');
    const project = await this.updateProject.execute(actor, params.projectId, body);
    sendSuccess(response, project);
  };

  remove = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<ProjectIdParams>(response, 'params');
    const result = await this.deleteProject.execute(actor, params.projectId);
    sendSuccess(response, result);
  };

  addMember = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<ProjectIdParams>(response, 'params');
    const body = validated<AddProjectMemberRequest>(response, 'body');
    const member = await this.addProjectMember.execute(actor, params.projectId, body);
    sendSuccess(response, member, 201);
  };

  removeMember = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<ProjectMemberParams>(response, 'params');
    const result = await this.removeProjectMember.execute(actor, params.projectId, params.userId);
    sendSuccess(response, result);
  };
}
