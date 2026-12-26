import { Router } from 'express';
import { validate } from '@/shared/http/validate';
import type { AuthController } from '@/modules/auth/http/AuthController';
import { loginUserSchema, registerUserSchema } from '@/modules/auth/http/AuthSchemas';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validate({ body: registerUserSchema }), controller.register);
  router.post('/login', validate({ body: loginUserSchema }), controller.login);

  return router;
}
