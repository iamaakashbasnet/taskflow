import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ForeignKeyConstraintError, UniqueConstraintError, ValidationError as SequelizeValidationError } from 'sequelize';
import { ZodError } from 'zod';
import { AppError, NotFoundError } from '@/shared/errors';
import { logger } from '@/shared/logger';
import { sendFailure } from '@/shared/http/response';
import { formatZodError } from '@/shared/http/validate';

export const notFoundHandler: RequestHandler = (request, _response, next) => {
  next(new NotFoundError(`Route ${request.method} ${request.path} was not found`));
};

/**
 * Centralizes error translation so controllers and use cases only throw typed
 * domain errors and every failure leaves the API in the same envelope.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
  if (response.headersSent) {
    return;
  }

  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      logger.error({ err: error, path: request.originalUrl }, 'Unexpected application error');
    }
    sendFailure(response, error.statusCode, {
      code: error.code,
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    });
    return;
  }

  if (error instanceof ZodError) {
    sendFailure(response, 400, {
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: formatZodError(error),
    });
    return;
  }

  if (error instanceof UniqueConstraintError) {
    sendFailure(response, 409, {
      code: 'CONFLICT',
      message: 'A record with the same unique value already exists',
    });
    return;
  }

  if (error instanceof ForeignKeyConstraintError) {
    sendFailure(response, 409, {
      code: 'CONFLICT',
      message: 'The operation violates a data relationship constraint',
    });
    return;
  }

  if (error instanceof SequelizeValidationError) {
    sendFailure(response, 400, {
      code: 'VALIDATION_ERROR',
      message: 'The request contains invalid values',
    });
    return;
  }

  // Body parser errors (malformed JSON, payload too large) expose a status.
  const maybeHttpError = error as { status?: unknown; type?: unknown; message?: unknown };
  if (maybeHttpError.type === 'entity.parse.failed') {
    sendFailure(response, 400, {
      code: 'INVALID_JSON',
      message: 'Request body is not valid JSON',
    });
    return;
  }
  if (maybeHttpError.type === 'entity.too.large') {
    sendFailure(response, 413, {
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request body is too large',
    });
    return;
  }

  logger.error(
    { err: error, method: request.method, path: request.originalUrl },
    'Unhandled error',
  );
  sendFailure(response, 500, {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
  });
};
