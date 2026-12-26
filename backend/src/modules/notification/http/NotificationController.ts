import type { Request, Response } from 'express';
import { getAuthenticatedActor } from '@/modules/auth/http/AuthMiddleware';
import type { ListNotificationsUseCase } from '@/modules/notification/application/use-cases/ListNotificationsUseCase';
import type { MarkNotificationReadUseCase } from '@/modules/notification/application/use-cases/MarkNotificationReadUseCase';
import type { NotificationIdParams } from '@/modules/task/http/TaskSchemas';
import { sendSuccess } from '@/shared/http/response';
import { validated } from '@/shared/http/validate';

export class NotificationController {
  constructor(
    private readonly listNotifications: ListNotificationsUseCase,
    private readonly markNotificationRead: MarkNotificationReadUseCase,
  ) {}

  list = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const notifications = await this.listNotifications.execute(actor.id);
    sendSuccess(response, notifications);
  };

  markRead = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const params = validated<NotificationIdParams>(response, 'params');
    const notification = await this.markNotificationRead.execute(actor.id, params.notificationId);
    sendSuccess(response, notification);
  };
}
