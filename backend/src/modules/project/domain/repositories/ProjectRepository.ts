import type { Project } from '@/modules/project/domain/entities/Project';
import type { ProjectMember } from '@/modules/project/domain/entities/ProjectMember';

export type ProjectSortField = 'name' | 'createdAt' | 'updatedAt';
export type SortOrder = 'asc' | 'desc';

export interface CreateProjectInput {
  name: string;
  description: string | null;
  createdById: string;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string | null;
}

export interface ListProjectsQuery {
  actorId: string;
  isAdmin: boolean;
  search?: string;
  sortBy: ProjectSortField;
  sortOrder: SortOrder;
  limit: number;
  offset: number;
}

export interface ProjectDetails {
  project: Project;
  members: ProjectMember[];
}

export interface ProjectListResult {
  items: Project[];
  total: number;
}

export interface ProjectRepository {
  createWithCreator(input: CreateProjectInput): Promise<ProjectDetails>;
  findById(id: string): Promise<Project | null>;
  findDetailsById(id: string): Promise<ProjectDetails | null>;
  list(query: ListProjectsQuery): Promise<ProjectListResult>;
  update(id: string, input: UpdateProjectInput): Promise<Project>;
  softDelete(id: string): Promise<void>;
  isMember(projectId: string, userId: string): Promise<boolean>;
  addMember(projectId: string, userId: string): Promise<ProjectMember>;
  removeMember(projectId: string, userId: string, actorId: string): Promise<void>;
}
