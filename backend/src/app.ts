import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import express, { Router, type Express } from 'express';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import { env } from '@/config/env';
import { AuthController } from '@/modules/auth/auth.controller';
import { createAuthenticateMiddleware } from '@/modules/auth/auth.middleware';
import { createAuthRouter } from '@/modules/auth/auth.routes';
import { AuthService } from '@/modules/auth/auth.service';
import { UserController } from '@/modules/user/user.controller';
import { createUserRouter } from '@/modules/user/user.routes';
import { SequelizeUserRepository } from '@/modules/user/user.sequelize-repository';
import { UserService } from '@/modules/user/user.service';
import { sequelize } from '@/shared/database';
import { logger } from '@/shared/logger';
import { corsMiddleware } from '@/shared/http/cors';
import { errorHandler, notFoundHandler } from '@/shared/http/errorHandler';
import { createHealthRouter } from '@/shared/http/healthRoutes';

function loadOpenApiDocument(): Record<string, unknown> {
  const specPath = path.resolve(__dirname, '..', 'openapi.yaml');
  return YAML.parse(readFileSync(specPath, 'utf8')) as Record<string, unknown>;
}

/** Builds the Express application and wires repositories, services and controllers. */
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

  const userRepository = new SequelizeUserRepository();
  const userService = new UserService(userRepository);
  const authService = new AuthService(userRepository, {
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    bcryptRounds: env.BCRYPT_ROUNDS,
  });

  const apiRouter = Router();
  apiRouter.use('/auth', createAuthRouter(new AuthController(authService)));
  apiRouter.use(
    '/users',
    createUserRouter(
      new UserController(userService),
      createAuthenticateMiddleware(authService),
    ),
  );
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
