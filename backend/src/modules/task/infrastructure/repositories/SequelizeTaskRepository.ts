import { Op, type Transaction, type WhereOptions } from 'sequelize';
import { registerModels } from '@/database/models';
import type { NewTaskActivity, TaskActivity } from '@/modules/activity/domain/entities/TaskActivity';
import { TaskActivityModel } from '@/modules/activity/infrastructure/models/TaskActivityModel';
import { OutboxEventModel } from '@/modules/notification/infrastructure/models/OutboxEventModel';
import { ProjectMemberModel } from '@/modules/project/infrastructure/models/ProjectMemberModel';
import { ProjectModel } from '@/modules/project/infrastructure/models/ProjectModel';
import { Task } from '@/modules/task/domain/entities/Task';
import type {
  CreateTaskRecord,
  DashboardSnapshot,
  ListTasksQuery,
  OutboxEventInput,
  TaskAssignee,
  TaskDetails,
  TaskListResult,
  TaskRepository,
  UpdateTaskRecord,
} from '@/modules/task/domain/repositories/TaskRepository';
import { TaskModel } from '@/modules/task/infrastructure/models/TaskModel';
import { UserModel } from '@/modules/user/infrastructure/models/UserModel';
import { sequelize } from '@/shared/database';
import { NotFoundError } from '@/shared/errors';

registerModels();

function toDomainTask(model: TaskModel): Task {
  return new Task(
    model.id,
    model.projectId,
    model.title,
    model.description,
    model.status,
    model.priority,
    model.dueDate,
    model.assigneeId,
    model.createdById,
    model.createdAt,
    model.updatedAt,
    model.deletedAt ?? null,
  );
}

function toAssignee(user: UserModel | null | undefined): TaskAssignee | null {
  if (!user) {
    return null;
  }
  return { id: user.id, name: user.name, email: user.email };
}

function toActivity(model: TaskActivityModel): TaskActivity {
  const actor = model.get('actor') as UserModel | undefined;
  return {
    id: model.id,
    taskId: model.taskId,
    actorId: model.actorId,
    actorName: actor?.name ?? 'Unknown',
    action: model.action,
    fieldName: model.fieldName,
    oldValue: model.oldValue,
    newValue: model.newValue,
    createdAt: model.createdAt,
  };
}

async function writeActivities(
  activities: NewTaskActivity[],
  transaction: Transaction,
): Promise<void> {
  if (activities.length === 0) {
    return;
  }
  await TaskActivityModel.bulkCreate(
    activities.map((activity) => ({
      taskId: activity.taskId,
      actorId: activity.actorId,
      action: activity.action,
      fieldName: activity.fieldName ?? null,
      oldValue: activity.oldValue ?? null,
      newValue: activity.newValue ?? null,
    })),
    { transaction },
  );
}

async function writeOutbox(events: OutboxEventInput[], transaction: Transaction): Promise<void> {
  if (events.length === 0) {
    return;
  }
  await OutboxEventModel.bulkCreate(
    events.map((event) => ({
      eventType: event.eventType,
      payload: event.payload,
    })),
    { transaction },
  );
}

export class SequelizeTaskRepository implements TaskRepository {
  async create(
    input: CreateTaskRecord,
    activities: NewTaskActivity[],
    events: OutboxEventInput[],
  ): Promise<TaskDetails> {
    const taskId = await sequelize.transaction(async (transaction) => {
      const created = await TaskModel.create(input, { transaction });
      await writeActivities(
        activities.map((activity) => ({ ...activity, taskId: created.id })),
        transaction,
      );
      await writeOutbox(
        events.map((event) => ({
          ...event,
          payload: { ...event.payload, taskId: created.id },
        })),
        transaction,
      );
      return created.id;
    });

    const details = await this.findDetailsById(taskId);
    if (!details) {
      throw new NotFoundError('Task not found');
    }
    return details;
  }

  async findById(id: string): Promise<Task | null> {
    const model = await TaskModel.findOne({ where: { id, deletedAt: null } });
    return model ? toDomainTask(model) : null;
  }

  async findDetailsById(id: string): Promise<TaskDetails | null> {
    const model = await TaskModel.findOne({
      where: { id, deletedAt: null },
      attributes: [
        'id',
        'projectId',
        'title',
        'description',
        'status',
        'priority',
        'dueDate',
        'assigneeId',
        'createdById',
        'createdAt',
        'updatedAt',
        'deletedAt',
      ],
      include: [
        {
          model: UserModel,
          as: 'assignee',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
        {
          model: ProjectModel,
          as: 'project',
          attributes: ['id', 'name', 'createdById'],
          where: { deletedAt: null },
          required: true,
        },
        {
          model: TaskActivityModel,
          as: 'activities',
          attributes: [
            'id',
            'taskId',
            'actorId',
            'action',
            'fieldName',
            'oldValue',
            'newValue',
            'createdAt',
          ],
          include: [{ model: UserModel, as: 'actor', attributes: ['id', 'name'] }],
        },
      ],
      order: [[{ model: TaskActivityModel, as: 'activities' }, 'createdAt', 'ASC']],
    });

    if (!model) {
      return null;
    }

    const project = model.get('project') as ProjectModel;
    const activities = ((model.get('activities') as TaskActivityModel[] | undefined) ?? []).map(
      toActivity,
    );

    return {
      task: toDomainTask(model),
      assignee: toAssignee(model.get('assignee') as UserModel | null),
      project: { id: project.id, name: project.name, createdById: project.createdById },
      activities,
    };
  }

  async listByProject(query: ListTasksQuery): Promise<TaskListResult> {
    const where: WhereOptions<TaskModel> = {
      projectId: query.projectId,
      deletedAt: null,
    };
    if (query.status) {
      where.status = query.status;
    }
    if (query.priority) {
      where.priority = query.priority;
    }
    if (query.assigneeId !== undefined) {
      where.assigneeId = query.assigneeId;
    }

    const { rows, count } = await TaskModel.findAndCountAll({
      where,
      attributes: [
        'id',
        'projectId',
        'title',
        'description',
        'status',
        'priority',
        'dueDate',
        'assigneeId',
        'createdById',
        'createdAt',
        'updatedAt',
        'deletedAt',
      ],
      include: [
        {
          model: UserModel,
          as: 'assignee',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
      limit: query.limit,
      offset: query.offset,
      order: [['updatedAt', 'DESC']],
    });

    return {
      items: rows.map((row) => ({
        task: toDomainTask(row),
        assignee: toAssignee(row.get('assignee') as UserModel | null),
      })),
      total: count,
    };
  }

  async update(
    id: string,
    changes: UpdateTaskRecord,
    activities: NewTaskActivity[],
    events: OutboxEventInput[],
  ): Promise<TaskDetails> {
    await sequelize.transaction(async (transaction) => {
      const [affectedCount] = await TaskModel.update(changes, {
        where: { id, deletedAt: null },
        transaction,
      });
      if (affectedCount === 0) {
        throw new NotFoundError('Task not found');
      }
      await writeActivities(activities, transaction);
      await writeOutbox(events, transaction);
    });

    const details = await this.findDetailsById(id);
    if (!details) {
      throw new NotFoundError('Task not found');
    }
    return details;
  }

  async softDelete(id: string, activity: NewTaskActivity): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const [affectedCount] = await TaskModel.update(
        { deletedAt: new Date() },
        { where: { id, deletedAt: null }, transaction },
      );
      if (affectedCount === 0) {
        throw new NotFoundError('Task not found');
      }
      await writeActivities([activity], transaction);
    });
  }

  async getDashboard(actorId: string, isAdmin: boolean): Promise<DashboardSnapshot> {
    const projectWhere = { deletedAt: null };
    const accessibleProjectIds = isAdmin
      ? undefined
      : (
          await ProjectMemberModel.findAll({
            where: { userId: actorId },
            attributes: ['projectId'],
          })
        ).map((membership) => membership.projectId);

    const projectFilter = accessibleProjectIds
      ? { id: { [Op.in]: accessibleProjectIds }, ...projectWhere }
      : projectWhere;

    const [projectCount, recentProjects, tasks] = await Promise.all([
      ProjectModel.count({ where: projectFilter }),
      ProjectModel.findAll({
        where: projectFilter,
        attributes: ['id', 'name', 'updatedAt'],
        order: [['updatedAt', 'DESC']],
        limit: 5,
      }),
      TaskModel.findAll({
        where: {
          deletedAt: null,
          ...(accessibleProjectIds ? { projectId: { [Op.in]: accessibleProjectIds } } : {}),
        },
        attributes: ['id', 'title', 'status', 'projectId', 'assigneeId', 'dueDate', 'updatedAt'],
        include: [{ model: ProjectModel, as: 'project', attributes: ['id', 'name'] }],
        order: [['updatedAt', 'DESC']],
      }),
    ]);

    const today = new Date().toISOString().slice(0, 10);
    const tasksByStatus = { TODO: 0, IN_PROGRESS: 0, COMPLETED: 0 };
    let assignedToMe = 0;
    let overdue = 0;

    for (const task of tasks) {
      tasksByStatus[task.status] += 1;
      if (task.assigneeId === actorId) {
        assignedToMe += 1;
      }
      if (task.dueDate && task.dueDate < today && task.status !== 'COMPLETED') {
        overdue += 1;
      }
    }

    return {
      projectCount,
      taskCount: tasks.length,
      tasksByStatus,
      assignedToMe,
      overdue,
      recentProjects: recentProjects.map((project) => ({
        id: project.id,
        name: project.name,
        updatedAt: project.updatedAt,
      })),
      recentlyUpdatedTasks: tasks.slice(0, 8).map((task) => {
        const project = task.get('project') as ProjectModel;
        return {
          id: task.id,
          title: task.title,
          status: task.status,
          projectId: task.projectId,
          projectName: project.name,
          updatedAt: task.updatedAt,
        };
      }),
    };
  }
}
