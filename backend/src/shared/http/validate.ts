import type { RequestHandler, Response } from 'express';
import { ZodError, type ZodType } from 'zod';
import { ValidationError } from '@/shared/errors';

export type RequestPart = 'body' | 'params' | 'query';

export interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export interface ValidationIssue {
  path: string;
  message: string;
}

export function formatZodError(error: ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

/**
 * Parses the selected request parts with Zod and stores the typed result in
 * `res.locals.validated`. Controllers read it through `validated<T>()`, so the
 * raw Express request (with its `unknown` body/query) never reaches use cases.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (request, response, next) => {
    const validatedParts: Partial<Record<RequestPart, unknown>> = {};
    try {
      for (const part of ['params', 'query', 'body'] as const) {
        const schema = schemas[part];
        if (schema) {
          validatedParts[part] = schema.parse(request[part]);
        }
      }
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ValidationError('Request validation failed', formatZodError(error)));
        return;
      }
      next(error);
      return;
    }
    response.locals.validated = validatedParts;
    next();
  };
}

export function validated<T>(response: Response, part: RequestPart): T {
  const parts = response.locals.validated as Partial<Record<RequestPart, unknown>> | undefined;
  return parts?.[part] as T;
}
