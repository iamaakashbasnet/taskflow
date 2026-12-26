import type { Notification, NotificationType } from '@/modules/notification/domain/entities/Notification';

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  taskId: string | null;
  readAt: string | null;
  createdAt: string;
}

export function toNotificationDto(notification: Notification): NotificationDto {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    taskId: notification.taskId,
    readAt: notification.readAt ? notification.readAt.toISOString() : null,
    createdAt: notification.createdAt.toISOString(),
  };
}
