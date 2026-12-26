import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import type { TaskActivityAction } from '@/modules/activity/domain/entities/TaskActivity';
import { sequelize } from '@/shared/database';

export class TaskActivityModel extends Model<
  InferAttributes<TaskActivityModel>,
  InferCreationAttributes<TaskActivityModel>
> {
  declare id: CreationOptional<string>;
  declare taskId: string;
  declare actorId: string;
  declare action: TaskActivityAction;
  declare fieldName: string | null;
  declare oldValue: string | null;
  declare newValue: string | null;
  declare createdAt: CreationOptional<Date>;
}

TaskActivityModel.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    taskId: { type: DataTypes.UUID, allowNull: false },
    actorId: { type: DataTypes.UUID, allowNull: false },
    action: { type: DataTypes.STRING(32), allowNull: false },
    fieldName: { type: DataTypes.STRING(32), allowNull: true },
    oldValue: { type: DataTypes.TEXT, allowNull: true },
    newValue: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    tableName: 'task_activities',
    modelName: 'TaskActivity',
    underscored: true,
    timestamps: true,
    updatedAt: false,
  },
);
