import { Op, UniqueConstraintError, type Includeable, type WhereOptions } from 'sequelize';
import { registerModels } from '@/database/models';
import { Project } from '@/modules/project/domain/entities/Project';
import type { ProjectMember } from '@/modules/project/domain/entities/ProjectMember';
import type {
  CreateProjectInput,
  ListProjectsQuery,
  ProjectDetails,
  ProjectListResult,
  ProjectRepository,
  UpdateProjectInput,
} from '@/modules/project/domain/repositories/ProjectRepository';
import { TaskActivityModel } from '@/modules/activity/infrastructure/models/TaskActivityModel';
import { ProjectMemberModel } from '@/modules/project/infrastructure/models/ProjectMemberModel';
import { ProjectModel } from '@/modules/project/infrastructure/models/ProjectModel';
import { TaskModel } from '@/modules/task/infrastructure/models/TaskModel';
import { UserModel } from '@/modules/user/infrastructure/models/UserModel';
import { sequelize } from '@/shared/database';
import { ConflictError, NotFoundError } from '@/shared/errors';

registerModels();

const memberInclude: Includeable = {
  model: ProjectMemberModel,
  as: 'memberships',
  attributes: ['userId', 'createdAt'],
  include: [
    {
      model: UserModel,
      as: 'user',
      attributes: ['id', 'email', 'name', 'role'],
    },
  ],
};

function toDomainProject(model: ProjectModel): Project {
  return new Project(
    model.id,
    model.name,
    model.description,
    model.createdById,
    model.createdAt,
    model.updatedAt,
    model.deletedAt ?? null,
  );
}

function toProjectMember(membership: ProjectMemberModel): ProjectMember {
  const user = membership.get('user') as UserModel | undefined;
  if (!user) {
    throw new Error('Project member is missing the related user');
  }
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    joinedAt: membership.createdAt,
  };
}

function toProjectDetails(model: ProjectModel): ProjectDetails {
  const memberships = (model.get('memberships') as ProjectMemberModel[] | undefined) ?? [];
  const members = memberships
    .map(toProjectMember)
    .sort((left, right) => left.joinedAt.getTime() - right.joinedAt.getTime());
  return { project: toDomainProject(model), members };
}

export class SequelizeProjectRepository implements ProjectRepository {
  async createWithCreator(input: CreateProjectInput): Promise<ProjectDetails> {
    const projectId = await sequelize.transaction(async (transaction) => {
      const project = await ProjectModel.create(
        {
          name: input.name,
          description: input.description,
          createdById: input.createdById,
        },
        { transaction },
      );
      await ProjectMemberModel.create(
        { projectId: project.id, userId: input.createdById },
        { transaction },
      );
      return project.id;
    });

    const details = await this.findDetailsById(projectId);
    if (!details) {
      throw new NotFoundError('Project not found');
    }
    return details;
  }

  async findById(id: string): Promise<Project | null> {
    const model = await ProjectModel.findOne({
      where: { id, deletedAt: null },
    });
    return model ? toDomainProject(model) : null;
  }

  async findDetailsById(id: string): Promise<ProjectDetails | null> {
    const model = await ProjectModel.findOne({
      where: { id, deletedAt: null },
      include: [memberInclude],
    });
    return model ? toProjectDetails(model) : null;
  }

  async list(query: ListProjectsQuery): Promise<ProjectListResult> {
    const where: WhereOptions<ProjectModel> = { deletedAt: null };
    if (query.search) {
      where.name = { [Op.iLike]: `%${query.search}%` };
    }

    const include: Includeable[] = query.isAdmin
      ? []
      : [
          {
            model: ProjectMemberModel,
            as: 'memberships',
            attributes: [],
            where: { userId: query.actorId },
            required: true,
          },
        ];

    const { rows, count } = await ProjectModel.findAndCountAll({
      where,
      include,
      distinct: true,
      limit: query.limit,
      offset: query.offset,
      order: [[query.sortBy, query.sortOrder.toUpperCase()]],
    });

    return {
      items: rows.map(toDomainProject),
      total: count,
    };
  }

  async update(id: string, input: UpdateProjectInput): Promise<Project> {
    const [affectedCount, updatedRows] = await ProjectModel.update(input, {
      where: { id, deletedAt: null },
      returning: true,
    });
    const updated = updatedRows[0];
    if (affectedCount === 0 || !updated) {
      throw new NotFoundError('Project not found');
    }
    return toDomainProject(updated);
  }

  async softDelete(id: string): Promise<void> {
    const [affectedCount] = await ProjectModel.update(
      { deletedAt: new Date() },
      { where: { id, deletedAt: null } },
    );
    if (affectedCount === 0) {
      throw new NotFoundError('Project not found');
    }
  }

  async isMember(projectId: string, userId: string): Promise<boolean> {
    const membership = await ProjectMemberModel.findOne({
      where: { projectId, userId },
      attributes: ['id'],
    });
    return membership !== null;
  }

  async addMember(projectId: string, userId: string): Promise<ProjectMember> {
    try {
      const membership = await ProjectMemberModel.create({ projectId, userId });
      const user = await UserModel.findByPk(userId, {
        attributes: ['id', 'email', 'name', 'role'],
      });
      if (!user) {
        throw new NotFoundError('User not found');
      }
      return {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        joinedAt: membership.createdAt,
      };
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ConflictError('This user is already a project member', 'ALREADY_PROJECT_MEMBER');
      }
      throw error;
    }
  }

  async removeMember(projectId: string, userId: string, actorId: string): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const assignedTasks = await TaskModel.findAll({
        where: { projectId, assigneeId: userId, deletedAt: null },
        attributes: ['id'],
        transaction,
      });

      if (assignedTasks.length > 0) {
        await TaskModel.update(
          { assigneeId: null },
          { where: { projectId, assigneeId: userId, deletedAt: null }, transaction },
        );
        await TaskActivityModel.bulkCreate(
          assignedTasks.map((task) => ({
            taskId: task.id,
            actorId,
            action: 'UNASSIGNED' as const,
            fieldName: 'assigneeId',
            oldValue: userId,
            newValue: null,
          })),
          { transaction },
        );
      }

      const deletedCount = await ProjectMemberModel.destroy({
        where: { projectId, userId },
        transaction,
      });
      if (deletedCount === 0) {
        throw new NotFoundError('Project member not found');
      }
    });
  }
}
