import { AddProjectMemberUseCase } from '@/modules/project/application/use-cases/AddProjectMemberUseCase';
import { CreateProjectUseCase } from '@/modules/project/application/use-cases/CreateProjectUseCase';
import { DeleteProjectUseCase } from '@/modules/project/application/use-cases/DeleteProjectUseCase';
import { GetProjectUseCase } from '@/modules/project/application/use-cases/GetProjectUseCase';
import { ListProjectsUseCase } from '@/modules/project/application/use-cases/ListProjectsUseCase';
import { RemoveProjectMemberUseCase } from '@/modules/project/application/use-cases/RemoveProjectMemberUseCase';
import { UpdateProjectUseCase } from '@/modules/project/application/use-cases/UpdateProjectUseCase';
import type { ProjectRepository } from '@/modules/project/domain/repositories/ProjectRepository';
import { ProjectController } from '@/modules/project/http/ProjectController';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';

export class ProjectControllerFactory {
  static make(projectRepository: ProjectRepository, userRepository: UserRepository): ProjectController {
    return new ProjectController(
      new CreateProjectUseCase(projectRepository),
      new ListProjectsUseCase(projectRepository),
      new GetProjectUseCase(projectRepository),
      new UpdateProjectUseCase(projectRepository),
      new DeleteProjectUseCase(projectRepository),
      new AddProjectMemberUseCase(projectRepository, userRepository),
      new RemoveProjectMemberUseCase(projectRepository),
    );
  }
}
