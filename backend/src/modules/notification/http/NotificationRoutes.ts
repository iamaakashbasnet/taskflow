import { Router, type RequestHandler } from 'express';
import type { NotificationController } from '@/modules/notification/http/NotificationController';
import { notificationIdParamsSchema } from '@/modules/task/http/TaskSchemas';
import { validate } from '@/shared/http/validate';

export function createNotificationRouter(
  controller: NotificationController,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate);
  router.get('/', controller.list);
  router.patch(
    '/:notificationId/read',
    validate({ params: notificationIdParamsSchema }),
    controller.markRead,
  );
  return router;
}
