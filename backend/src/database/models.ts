import { TaskActivityModel } from '@/modules/activity/infrastructure/models/TaskActivityModel';
import { NotificationModel } from '@/modules/notification/infrastructure/models/NotificationModel';
import { OutboxEventModel } from '@/modules/notification/infrastructure/models/OutboxEventModel';
import { ProcessedEventModel } from '@/modules/notification/infrastructure/models/ProcessedEventModel';
import { ProjectMemberModel } from '@/modules/project/infrastructure/models/ProjectMemberModel';
import { ProjectModel } from '@/modules/project/infrastructure/models/ProjectModel';
import { TaskModel } from '@/modules/task/infrastructure/models/TaskModel';
import { UserModel } from '@/modules/user/infrastructure/models/UserModel';

let registered = false;

/** Registers Sequelize associations used by project, task and notification queries. */
export function registerModels(): void {
  if (registered) {
    return;
  }

  ProjectModel.belongsTo(UserModel, { as: 'creator', foreignKey: 'createdById' });
  ProjectModel.hasMany(ProjectMemberModel, { as: 'memberships', foreignKey: 'projectId' });
  ProjectModel.hasMany(TaskModel, { as: 'tasks', foreignKey: 'projectId' });
  ProjectMemberModel.belongsTo(ProjectModel, { as: 'project', foreignKey: 'projectId' });
  ProjectMemberModel.belongsTo(UserModel, { as: 'user', foreignKey: 'userId' });
  UserModel.hasMany(ProjectMemberModel, { as: 'projectMemberships', foreignKey: 'userId' });

  TaskModel.belongsTo(ProjectModel, { as: 'project', foreignKey: 'projectId' });
  TaskModel.belongsTo(UserModel, { as: 'assignee', foreignKey: 'assigneeId' });
  TaskModel.belongsTo(UserModel, { as: 'creator', foreignKey: 'createdById' });
  TaskModel.hasMany(TaskActivityModel, { as: 'activities', foreignKey: 'taskId' });
  TaskActivityModel.belongsTo(TaskModel, { as: 'task', foreignKey: 'taskId' });
  TaskActivityModel.belongsTo(UserModel, { as: 'actor', foreignKey: 'actorId' });

  NotificationModel.belongsTo(UserModel, { as: 'user', foreignKey: 'userId' });
  NotificationModel.belongsTo(TaskModel, { as: 'task', foreignKey: 'taskId' });

  void OutboxEventModel;
  void ProcessedEventModel;

  registered = true;
}
