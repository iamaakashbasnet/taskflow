import { UniqueConstraintError } from 'sequelize';
import type { Notification } from '@/modules/notification/domain/entities/Notification';
import type {
  CreateNotificationInput,
  NotificationRepository,
} from '@/modules/notification/domain/repositories/NotificationRepository';
import { NotificationModel } from '@/modules/notification/infrastructure/models/NotificationModel';
import { ProcessedEventModel } from '@/modules/notification/infrastructure/models/ProcessedEventModel';
import { NotFoundError } from '@/shared/errors';

function toDomain(model: NotificationModel): Notification {
  return {
    id: model.id,
    userId: model.userId,
    type: model.type,
    title: model.title,
    message: model.message,
    taskId: model.taskId,
    readAt: model.readAt,
    createdAt: model.createdAt,
  };
}

export class SequelizeNotificationRepository implements NotificationRepository {
  async listForUser(userId: string, limit: number): Promise<Notification[]> {
    const rows = await NotificationModel.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
      limit,
    });
    return rows.map(toDomain);
  }

  async markRead(id: string, userId: string): Promise<Notification> {
    const notification = await NotificationModel.findOne({ where: { id, userId } });
    if (!notification) {
      throw new NotFoundError('Notification not found');
    }
    if (!notification.readAt) {
      notification.readAt = new Date();
      await notification.save();
    }
    return toDomain(notification);
  }

  async createIfNew(input: CreateNotificationInput): Promise<Notification> {
    try {
      const created = await NotificationModel.create(input);
      return toDomain(created);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        const existing = await NotificationModel.findOne({ where: { eventId: input.eventId } });
        if (existing) {
          return toDomain(existing);
        }
      }
      throw error;
    }
  }

  async hasProcessed(eventId: string): Promise<boolean> {
    const row = await ProcessedEventModel.findByPk(eventId);
    return row !== null;
  }

  async markProcessed(eventId: string): Promise<void> {
    try {
      await ProcessedEventModel.create({ eventId });
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) {
        throw error;
      }
    }
  }
}
