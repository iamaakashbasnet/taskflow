import { UnauthenticatedError } from '@/shared/errors';
import type { TokenService } from '@/modules/auth/domain/ports/TokenService';
import type { Actor } from '@/modules/user/domain/entities/User';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';

export class AuthenticateTokenUseCase {
  constructor(
    private readonly tokenService: TokenService,
    private readonly users: UserRepository,
  ) {}

  async execute(token: string): Promise<Actor> {
    const payload = this.tokenService.verify(token);
    const actor = await this.users.findActorById(payload.userId);
    if (!actor) {
      throw new UnauthenticatedError('INVALID_TOKEN', 'The account for this token no longer exists');
    }
    return actor;
  }
}
