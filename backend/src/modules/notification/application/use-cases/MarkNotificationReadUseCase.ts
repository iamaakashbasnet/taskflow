import {
  toNotificationDto,
  type NotificationDto,
} from '@/modules/notification/application/dto/NotificationDto';
import type { NotificationRepository } from '@/modules/notification/domain/repositories/NotificationRepository';

export class MarkNotificationReadUseCase {
  constructor(private readonly notifications: NotificationRepository) {}

  async execute(userId: string, notificationId: string): Promise<NotificationDto> {
    const notification = await this.notifications.markRead(notificationId, userId);
    return toNotificationDto(notification);
  }
}
