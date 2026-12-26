import type { Request, Response } from 'express';
import { getAuthenticatedActor } from '@/modules/auth/http/AuthMiddleware';
import { sendSuccess } from '@/shared/http/response';
import { validated } from '@/shared/http/validate';
import type { GetOwnProfileUseCase } from '@/modules/user/application/use-cases/GetOwnProfileUseCase';
import type { UpdateOwnProfileUseCase } from '@/modules/user/application/use-cases/UpdateOwnProfileUseCase';
import type { UpdateProfileRequest } from '@/modules/user/http/UserSchemas';

export class UserController {
  constructor(
    private readonly getOwnProfile: GetOwnProfileUseCase,
    private readonly updateOwnProfile: UpdateOwnProfileUseCase,
  ) {}

  getMe = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const user = await this.getOwnProfile.execute(actor.id);
    sendSuccess(response, user);
  };

  updateMe = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const body = validated<UpdateProfileRequest>(response, 'body');
    const user = await this.updateOwnProfile.execute(actor.id, body);
    sendSuccess(response, user);
  };
}
