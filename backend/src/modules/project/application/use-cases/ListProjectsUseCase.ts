import {
  toProjectDto,
  type PaginatedProjectsDto,
} from '@/modules/project/application/dto/ProjectDto';
import type {
  ProjectRepository,
  ProjectSortField,
  SortOrder,
} from '@/modules/project/domain/repositories/ProjectRepository';
import type { Actor } from '@/modules/user/domain/entities/User';

export interface ListProjectsInput {
  page: number;
  pageSize: number;
  search?: string;
  sortBy: ProjectSortField;
  sortOrder: SortOrder;
}

export class ListProjectsUseCase {
  constructor(private readonly projects: ProjectRepository) {}

  async execute(actor: Actor, input: ListProjectsInput): Promise<PaginatedProjectsDto> {
    const search = input.search?.trim();
    const result = await this.projects.list({
      actorId: actor.id,
      isAdmin: actor.role === 'ADMIN',
      search: search && search.length > 0 ? search : undefined,
      sortBy: input.sortBy,
      sortOrder: input.sortOrder,
      limit: input.pageSize,
      offset: (input.page - 1) * input.pageSize,
    });

    return {
      items: result.items.map(toProjectDto),
      pagination: {
        page: input.page,
        pageSize: input.pageSize,
        total: result.total,
        totalPages: result.total === 0 ? 0 : Math.ceil(result.total / input.pageSize),
      },
    };
  }
}
