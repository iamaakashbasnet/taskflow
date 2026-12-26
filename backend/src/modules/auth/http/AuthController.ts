import type { Request, Response } from 'express';
import { sendSuccess } from '@/shared/http/response';
import { validated } from '@/shared/http/validate';
import type { LoginUserUseCase } from '@/modules/auth/application/use-cases/LoginUserUseCase';
import type { RegisterUserUseCase } from '@/modules/auth/application/use-cases/RegisterUserUseCase';
import type { AuthResult } from '@/modules/auth/application/dto/AuthResult';
import type {
  LoginUserRequest,
  RegisterUserRequest,
} from '@/modules/auth/http/AuthSchemas';

function toAuthResponse(result: AuthResult) {
  return {
    user: result.user,
    accessToken: result.accessToken,
    tokenType: 'Bearer' as const,
    expiresInSeconds: result.expiresInSeconds,
  };
}

export class AuthController {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly loginUser: LoginUserUseCase,
  ) {}

  register = async (_request: Request, response: Response): Promise<void> => {
    const body = validated<RegisterUserRequest>(response, 'body');
    const result = await this.registerUser.execute(body);
    sendSuccess(response, toAuthResponse(result), 201);
  };

  login = async (_request: Request, response: Response): Promise<void> => {
    const body = validated<LoginUserRequest>(response, 'body');
    const result = await this.loginUser.execute(body);
    sendSuccess(response, toAuthResponse(result));
  };
}
