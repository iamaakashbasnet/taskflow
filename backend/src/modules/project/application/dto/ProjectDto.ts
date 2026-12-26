import type { Project } from '@/modules/project/domain/entities/Project';
import type { ProjectMember } from '@/modules/project/domain/entities/ProjectMember';
import type { ProjectDetails } from '@/modules/project/domain/repositories/ProjectRepository';
import type { UserRole } from '@/modules/user/domain/entities/User';

export interface ProjectDto {
  id: string;
  name: string;
  description: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMemberDto {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  joinedAt: string;
}

export interface ProjectDetailsDto extends ProjectDto {
  members: ProjectMemberDto[];
}

export interface PaginatedProjectsDto {
  items: ProjectDto[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export function toProjectDto(project: Project): ProjectDto {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    createdById: project.createdById,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function toProjectMemberDto(member: ProjectMember): ProjectMemberDto {
  return {
    userId: member.userId,
    email: member.email,
    name: member.name,
    role: member.role,
    joinedAt: member.joinedAt.toISOString(),
  };
}

export function toProjectDetailsDto(details: ProjectDetails): ProjectDetailsDto {
  return {
    ...toProjectDto(details.project),
    members: details.members.map(toProjectMemberDto),
  };
}
