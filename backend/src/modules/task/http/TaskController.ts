import type { Request, Response } from 'express';
import { getAuthenticatedActor } from '@/modules/auth/http/AuthMiddleware';
import type { CreateTaskUseCase } from '@/modules/task/application/use-cases/CreateTaskUseCase';
import type { DeleteTaskUseCase } from '@/modules/task/application/use-cases/DeleteTaskUseCase';
import type { GetDashboardUseCase } from '@/modules/task/application/use-cases/GetDashboardUseCase';
import type { GetTaskUseCase } from '@/modules/task/application/use-cases/GetTaskUseCase';
import type { ListProjectTasksUseCase } from '@/modules/task/application/use-cases/ListProjectTasksUseCase';
import type { UpdateTaskUseCase } from '@/modules/task/application/use-cases/UpdateTaskUseCase';
import type {
  CreateTaskRequest,
  ListTasksQuery,
  ProjectIdParams,
  TaskIdParams,
  UpdateTaskRequest,
} from '@/modules/task/http/TaskSchemas';
import { sendSuccess } from '@/shared/http/response';
import { validated } from '@/shared/http/validate';

export class TaskController {
  constructor(
    private readonly createTask: CreateTaskUseCase,
    private readonly listProjectTasks: ListProjectTasksUseCase,
    private readonly getTask: GetTaskUseCase,
    private readonly updateTask: UpdateTaskUseCase,
    private readonly deleteTask: DeleteTaskUseCase,
    private readonly getDashboard: GetDashboardUseCase,
  ) {}

  create = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<ProjectIdParams>(response, 'params');
    const body = validated<CreateTaskRequest>(response, 'body');
    const task = await this.createTask.execute(actor, params.projectId, body);
    sendSuccess(response, task, 201);
  };

  listByProject = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<ProjectIdParams>(response, 'params');
    const query = validated<ListTasksQuery>(response, 'query');
    const result = await this.listProjectTasks.execute(actor, params.projectId, query);
    sendSuccess(response, result);
  };

  getById = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<TaskIdParams>(response, 'params');
    const task = await this.getTask.execute(actor, params.taskId);
    sendSuccess(response, task);
  };

  update = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<TaskIdParams>(response, 'params');
    const body = validated<UpdateTaskRequest>(response, 'body');
    const task = await this.updateTask.execute(actor, params.taskId, body);
    sendSuccess(response, task);
  };

  remove = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<TaskIdParams>(response, 'params');
    const result = await this.deleteTask.execute(actor, params.taskId);
    sendSuccess(response, result);
  };

  dashboard = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const dashboard = await this.getDashboard.execute(actor);
    sendSuccess(response, dashboard);
  };
}
