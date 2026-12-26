import type { RequestHandler } from 'express';
import { env } from '@/config/env';

const allowedOrigins = new Set(
  env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
);
const allowAnyOrigin = allowedOrigins.has('*');

/** Allows the browser frontend to call the API directly from configured origins. */
export const corsMiddleware: RequestHandler = (request, response, next) => {
  const requestOrigin = request.headers.origin;
  const originAllowed =
    requestOrigin !== undefined && (allowAnyOrigin || allowedOrigins.has(requestOrigin));

  if (originAllowed) {
    response.setHeader('Access-Control-Allow-Origin', allowAnyOrigin ? '*' : requestOrigin);
    response.setHeader('Vary', 'Origin');
  }

  if (request.method === 'OPTIONS') {
    if (originAllowed) {
      response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.setHeader('Access-Control-Max-Age', '86400');
    }
    response.status(204).end();
    return;
  }

  next();
};
