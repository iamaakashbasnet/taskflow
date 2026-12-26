import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '@/shared/database';

export class ProjectMemberModel extends Model<
  InferAttributes<ProjectMemberModel>,
  InferCreationAttributes<ProjectMemberModel>
> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare userId: string;
  declare createdAt: CreationOptional<Date>;
}

ProjectMemberModel.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    projectId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'project_members',
    modelName: 'ProjectMember',
    underscored: true,
    timestamps: true,
    updatedAt: false,
  },
);
