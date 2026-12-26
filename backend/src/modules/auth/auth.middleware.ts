import type { RequestHandler, Response } from 'express';
import { UnauthenticatedError } from '@/shared/errors';
import type { Actor } from '@/modules/user/user.entity';
import type { AuthService } from '@/modules/auth/auth.service';

/**
 * Extracts the Bearer token, verifies it through AuthService and stores the
 * resolved actor in `res.locals.actor`.
 */
export function createAuthenticateMiddleware(authService: AuthService): RequestHandler {
  return async (request, response, next) => {
    const authorizationHeader = request.headers.authorization;
    if (!authorizationHeader) {
      next(new UnauthenticatedError('UNAUTHENTICATED', 'Authentication is required'));
      return;
    }

    const [scheme, token, ...rest] = authorizationHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token || rest.length > 0) {
      next(
        new UnauthenticatedError(
          'INVALID_TOKEN',
          'Authorization header must use the Bearer scheme with a single token',
        ),
      );
      return;
    }

    try {
      const actor = await authService.authenticate(token);
      response.locals.actor = actor;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function getAuthenticatedActor(response: Response): Actor {
  const actor = response.locals.actor as Actor | undefined;
  if (!actor) {
    throw new UnauthenticatedError('UNAUTHENTICATED', 'Authentication is required');
  }
  return actor;
}
