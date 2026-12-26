import type { Request, Response } from 'express';
import { sendSuccess } from '@/shared/http/response';
import { validated } from '@/shared/http/validate';
import type { AuthService, AuthResult } from '@/modules/auth/auth.service';
import type { LoginUserRequest, RegisterUserRequest } from '@/modules/auth/auth.schema';

function toAuthResponse(result: AuthResult) {
  return {
    user: result.user,
    accessToken: result.accessToken,
    tokenType: 'Bearer' as const,
    expiresInSeconds: result.expiresInSeconds,
  };
}

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (_request: Request, response: Response): Promise<void> => {
    const body = validated<RegisterUserRequest>(response, 'body');
    const result = await this.authService.register(body);
    sendSuccess(response, toAuthResponse(result), 201);
  };

  login = async (_request: Request, response: Response): Promise<void> => {
    const body = validated<LoginUserRequest>(response, 'body');
    const result = await this.authService.login(body);
    sendSuccess(response, toAuthResponse(result));
  };
}
