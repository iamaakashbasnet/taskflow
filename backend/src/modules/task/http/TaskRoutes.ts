import { Router, type RequestHandler } from 'express';
import type { TaskController } from '@/modules/task/http/TaskController';
import {
  createTaskSchema,
  listTasksQuerySchema,
  projectIdParamsSchema,
  taskIdParamsSchema,
  updateTaskSchema,
} from '@/modules/task/http/TaskSchemas';
import { validate } from '@/shared/http/validate';

export function createProjectTaskRouter(
  controller: TaskController,
  authenticate: RequestHandler,
): Router {
  const router = Router({ mergeParams: true });
  router.use(authenticate);
  router.post(
    '/',
    validate({ params: projectIdParamsSchema, body: createTaskSchema }),
    controller.create,
  );
  router.get(
    '/',
    validate({ params: projectIdParamsSchema, query: listTasksQuerySchema }),
    controller.listByProject,
  );
  return router;
}

export function createTaskRouter(controller: TaskController, authenticate: RequestHandler): Router {
  const router = Router();
  router.use(authenticate);
  router.get('/:taskId', validate({ params: taskIdParamsSchema }), controller.getById);
  router.patch(
    '/:taskId',
    validate({ params: taskIdParamsSchema, body: updateTaskSchema }),
    controller.update,
  );
  router.delete('/:taskId', validate({ params: taskIdParamsSchema }), controller.remove);
  return router;
}
