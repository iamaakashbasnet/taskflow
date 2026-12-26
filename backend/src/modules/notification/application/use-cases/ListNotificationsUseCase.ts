import {
  toNotificationDto,
  type NotificationDto,
} from '@/modules/notification/application/dto/NotificationDto';
import type { NotificationRepository } from '@/modules/notification/domain/repositories/NotificationRepository';

export class ListNotificationsUseCase {
  constructor(private readonly notifications: NotificationRepository) {}

  async execute(userId: string): Promise<NotificationDto[]> {
    const items = await this.notifications.listForUser(userId, 50);
    return items.map(toNotificationDto);
  }
}
