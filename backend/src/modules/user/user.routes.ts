import { Router, type RequestHandler } from 'express';
import { validate } from '@/shared/http/validate';
import type { UserController } from '@/modules/user/user.controller';
import { updateProfileSchema } from '@/modules/user/user.schema';

export function createUserRouter(controller: UserController, authenticate: RequestHandler): Router {
  const router = Router();

  router.use(authenticate);
  router.get('/me', controller.getMe);
  router.patch('/me', validate({ body: updateProfileSchema }), controller.updateMe);

  return router;
}
