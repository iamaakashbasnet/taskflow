import { ListNotificationsUseCase } from '@/modules/notification/application/use-cases/ListNotificationsUseCase';
import { MarkNotificationReadUseCase } from '@/modules/notification/application/use-cases/MarkNotificationReadUseCase';
import type { NotificationRepository } from '@/modules/notification/domain/repositories/NotificationRepository';
import { NotificationController } from '@/modules/notification/http/NotificationController';

export class NotificationControllerFactory {
  static make(notificationRepository: NotificationRepository): NotificationController {
    return new NotificationController(
      new ListNotificationsUseCase(notificationRepository),
      new MarkNotificationReadUseCase(notificationRepository),
    );
  }
}
