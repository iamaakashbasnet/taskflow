import { Router } from 'express';
import type { Sequelize } from 'sequelize';
import { sendSuccess } from '@/shared/http/response';

export function createHealthRouter(database: Sequelize): Router {
  const router = Router();

  router.get('/health', (_request, response) => {
    sendSuccess(response, { status: 'ok', timestamp: new Date().toISOString() });
  });

  router.get('/health/ready', async (_request, response) => {
    await database.authenticate();
    sendSuccess(response, { status: 'ready', database: 'up' });
  });

  return router;
}
