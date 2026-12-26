import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import { CreateTaskUseCase } from '@/modules/task/application/use-cases/CreateTaskUseCase';
import { DeleteTaskUseCase } from '@/modules/task/application/use-cases/DeleteTaskUseCase';
import { GetDashboardUseCase } from '@/modules/task/application/use-cases/GetDashboardUseCase';
import { GetTaskUseCase } from '@/modules/task/application/use-cases/GetTaskUseCase';
import { ListProjectTasksUseCase } from '@/modules/task/application/use-cases/ListProjectTasksUseCase';
import { UpdateTaskUseCase } from '@/modules/task/application/use-cases/UpdateTaskUseCase';
import type { TaskRepository } from '@/modules/task/domain/repositories/TaskRepository';
import { TaskController } from '@/modules/task/http/TaskController';

export class TaskControllerFactory {
  static make(taskRepository: TaskRepository, projectRepository: ProjectRepository): TaskController {
    return new TaskController(
      new CreateTaskUseCase(taskRepository, projectRepository),
      new ListProjectTasksUseCase(taskRepository, projectRepository),
      new GetTaskUseCase(taskRepository, projectRepository),
      new UpdateTaskUseCase(taskRepository, projectRepository),
      new DeleteTaskUseCase(taskRepository, projectRepository),
      new GetDashboardUseCase(taskRepository),
    );
  }
}
