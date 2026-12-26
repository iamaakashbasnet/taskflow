import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '@/shared/database';

export class ProcessedEventModel extends Model<
  InferAttributes<ProcessedEventModel>,
  InferCreationAttributes<ProcessedEventModel>
> {
  declare eventId: string;
  declare processedAt: CreationOptional<Date>;
}

ProcessedEventModel.init(
  {
    eventId: { type: DataTypes.UUID, primaryKey: true },
    processedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    tableName: 'processed_events',
    modelName: 'ProcessedEvent',
    underscored: true,
    timestamps: false,
  },
);
