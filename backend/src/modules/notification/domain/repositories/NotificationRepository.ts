import type { Notification, NotificationType } from '@/modules/notification/domain/entities/Notification';

export interface CreateNotificationInput {
  eventId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  taskId: string | null;
}

export interface NotificationRepository {
  listForUser(userId: string, limit: number): Promise<Notification[]>;
  markRead(id: string, userId: string): Promise<Notification>;
  createIfNew(input: CreateNotificationInput): Promise<Notification>;
  hasProcessed(eventId: string): Promise<boolean>;
  markProcessed(eventId: string): Promise<void>;
}
