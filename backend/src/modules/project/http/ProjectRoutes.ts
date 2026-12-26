import { Router, type RequestHandler } from 'express';
import type { ProjectController } from '@/modules/project/http/ProjectController';
import {
  addProjectMemberSchema,
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamsSchema,
  projectMemberParamsSchema,
  updateProjectSchema,
} from '@/modules/project/http/ProjectSchemas';
import { validate } from '@/shared/http/validate';

export function createProjectRouter(
  controller: ProjectController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.use(authenticate);
  router.post('/', validate({ body: createProjectSchema }), controller.create);
  router.get('/', validate({ query: listProjectsQuerySchema }), controller.list);
  router.get('/:projectId', validate({ params: projectIdParamsSchema }), controller.getById);
  router.patch(
    '/:projectId',
    validate({ params: projectIdParamsSchema, body: updateProjectSchema }),
    controller.update,
  );
  router.delete('/:projectId', validate({ params: projectIdParamsSchema }), controller.remove);
  router.post(
    '/:projectId/members',
    validate({ params: projectIdParamsSchema, body: addProjectMemberSchema }),
    controller.addMember,
  );
  router.delete(
    '/:projectId/members/:userId',
    validate({ params: projectMemberParamsSchema }),
    controller.removeMember,
  );

  return router;
}
