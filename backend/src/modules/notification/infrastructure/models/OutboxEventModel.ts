import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '@/shared/database';

export class OutboxEventModel extends Model<
  InferAttributes<OutboxEventModel>,
  InferCreationAttributes<OutboxEventModel>
> {
  declare id: CreationOptional<string>;
  declare eventType: string;
  declare payload: Record<string, unknown>;
  declare createdAt: CreationOptional<Date>;
  declare publishedAt: Date | null;
  declare attempts: CreationOptional<number>;
}

OutboxEventModel.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    eventType: { type: DataTypes.STRING(64), allowNull: false },
    payload: { type: DataTypes.JSONB, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    publishedAt: { type: DataTypes.DATE, allowNull: true },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  },
  {
    sequelize,
    tableName: 'outbox_events',
    modelName: 'OutboxEvent',
    underscored: true,
    timestamps: true,
    updatedAt: false,
  },
);
