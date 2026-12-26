import { Router } from 'express';
import { validate } from '@/shared/http/validate';
import type { AuthController } from '@/modules/auth/auth.controller';
import { loginUserSchema, registerUserSchema } from '@/modules/auth/auth.schema';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validate({ body: registerUserSchema }), controller.register);
  router.post('/login', validate({ body: loginUserSchema }), controller.login);

  return router;
}
