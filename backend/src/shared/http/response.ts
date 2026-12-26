import type { Response } from 'express';

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiFailure {
  success: false;
  error: ApiErrorBody;
}

/** Sends the standard success envelope used by every endpoint. */
export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
): Response<ApiSuccess<T>> {
  const body: ApiSuccess<T> = { success: true, data };
  return res.status(statusCode).json(body);
}

/** Sends the standard error envelope (used by the centralized error handler). */
export function sendFailure(
  res: Response,
  statusCode: number,
  error: ApiErrorBody,
): Response<ApiFailure> {
  const body: ApiFailure = { success: false, error };
  return res.status(statusCode).json(body);
}
