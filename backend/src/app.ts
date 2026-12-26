import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import express, { Router, type Express } from 'express';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import { env } from '@/config/env';
import { AuthControllerFactory } from '@/modules/auth/application/factories/AuthControllerFactory';
import { createAuthenticateMiddleware } from '@/modules/auth/http/AuthMiddleware';
import { createAuthRouter } from '@/modules/auth/http/AuthRoutes';
import { registerModels } from '@/database/models';
import { ProjectControllerFactory } from '@/modules/project/application/factories/ProjectControllerFactory';
import { createProjectRouter } from '@/modules/project/http/ProjectRoutes';
import { SequelizeProjectRepository } from '@/modules/project/infrastructure/repositories/SequelizeProjectRepository';
import { NotificationControllerFactory } from '@/modules/notification/application/factories/NotificationControllerFactory';
import { createNotificationRouter } from '@/modules/notification/http/NotificationRoutes';
import { SequelizeNotificationRepository } from '@/modules/notification/infrastructure/repositories/SequelizeNotificationRepository';
import { TaskControllerFactory } from '@/modules/task/application/factories/TaskControllerFactory';
import { createProjectTaskRouter, createTaskRouter } from '@/modules/task/http/TaskRoutes';
import { SequelizeTaskRepository } from '@/modules/task/infrastructure/repositories/SequelizeTaskRepository';
import { UserControllerFactory } from '@/modules/user/application/factories/UserControllerFactory';
import { SequelizeUserRepository } from '@/modules/user/infrastructure/repositories/SequelizeUserRepository';
import { createUserRouter } from '@/modules/user/http/UserRoutes';
import { sequelize } from '@/shared/database';
import { logger } from '@/shared/logger';
import { corsMiddleware } from '@/shared/http/cors';
import { errorHandler, notFoundHandler } from '@/shared/http/errorHandler';
import { createHealthRouter } from '@/shared/http/healthRoutes';

function loadOpenApiDocument(): Record<string, unknown> {
  const specPath = path.resolve(__dirname, '..', 'openapi.yaml');
  return YAML.parse(readFileSync(specPath, 'utf8')) as Record<string, unknown>;
}

/** Builds the Express application and wires repositories, use cases and controllers. */
export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');

  app.use(
    pinoHttp({
      logger,
      genReqId: (_request, response) => {
        const requestId = randomUUID();
        response.setHeader('x-request-id', requestId);
        return requestId;
      },
      customLogLevel: (_request, response, error) => {
        if (error || response.statusCode >= 500) return 'error';
        if (response.statusCode >= 400) return 'warn';
        return 'info';
      },
      redact: ['req.headers.authorization', 'req.headers.cookie'],
    }),
  );

  app.use(corsMiddleware);

  app.use(express.json({ limit: '100kb' }));

  app.use(createHealthRouter(sequelize));

  registerModels();

  const userRepository = new SequelizeUserRepository();
  const projectRepository = new SequelizeProjectRepository();
  const taskRepository = new SequelizeTaskRepository();
  const notificationRepository = new SequelizeNotificationRepository();
  const authModule = AuthControllerFactory.make({
    userRepository,
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    bcryptRounds: env.BCRYPT_ROUNDS,
  });
  const authenticate = createAuthenticateMiddleware(authModule.authenticateToken);
  const userController = UserControllerFactory.make(userRepository);
  const projectController = ProjectControllerFactory.make(projectRepository, userRepository);
  const taskController = TaskControllerFactory.make(taskRepository, projectRepository);
  const notificationController = NotificationControllerFactory.make(notificationRepository);

  const apiRouter = Router();
  apiRouter.use('/auth', createAuthRouter(authModule.controller));
  apiRouter.use('/users', createUserRouter(userController, authenticate));
  apiRouter.get('/dashboard', authenticate, taskController.dashboard);
  apiRouter.use('/projects', createProjectRouter(projectController, authenticate));
  apiRouter.use('/projects/:projectId/tasks', createProjectTaskRouter(taskController, authenticate));
  apiRouter.use('/tasks', createTaskRouter(taskController, authenticate));
  apiRouter.use('/notifications', createNotificationRouter(notificationController, authenticate));
  app.use('/api/v1', apiRouter);

  const openApiDocument = loadOpenApiDocument();
  app.get('/openapi.yaml', (_request, response) => {
    response.type('application/yaml').sendFile(path.resolve(__dirname, '..', 'openapi.yaml'));
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
