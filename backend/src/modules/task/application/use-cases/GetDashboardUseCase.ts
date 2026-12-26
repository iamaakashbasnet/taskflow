import { toDashboardDto, type DashboardDto } from '@/modules/task/application/dto/TaskDto';
import type { TaskRepository } from '@/modules/task/domain/repositories/TaskRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export class GetDashboardUseCase {
  constructor(private readonly tasks: TaskRepository) {}

  async execute(actor: Actor): Promise<DashboardDto> {
    const snapshot = await this.tasks.getDashboard(actor.id, actor.role === 'ADMIN');
    return toDashboardDto(snapshot);
  }
}
