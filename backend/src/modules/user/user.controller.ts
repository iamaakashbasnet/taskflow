import type { Request, Response } from 'express';
import { getAuthenticatedActor } from '@/modules/auth/auth.middleware';
import { sendSuccess } from '@/shared/http/response';
import { validated } from '@/shared/http/validate';
import type { UserService } from '@/modules/user/user.service';
import type { UpdateProfileRequest } from '@/modules/user/user.schema';

export class UserController {
  constructor(private readonly userService: UserService) {}

  getMe = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const user = await this.userService.getOwnProfile(actor.id);
    sendSuccess(response, user);
  };

  updateMe = async (_request: Request, response: Response): Promise<void> => {
    const actor = getAuthenticatedActor(response);
    const body = validated<UpdateProfileRequest>(response, 'body');
    const user = await this.userService.updateOwnProfile(actor.id, body);
    sendSuccess(response, user);
  };
}
