import { UnauthenticatedError } from '@/shared/errors';
import type { PasswordHasher } from '@/modules/auth/domain/ports/PasswordHasher';
import type { TokenService } from '@/modules/auth/domain/ports/TokenService';
import type { AuthResult } from '@/modules/auth/application/dto/AuthResult';
import { toUserDto } from '@/modules/user/application/dto/UserDto';
import { normalizeEmail } from '@/modules/user/domain/entities/User';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';

export interface LoginInput {
  email: string;
  password: string;
}

export class LoginUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: LoginInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const credentials = await this.users.findCredentialsByEmail(email);

    // Same error for unknown account and wrong password to avoid account enumeration.
    const invalidCredentials = new UnauthenticatedError(
      'INVALID_CREDENTIALS',
      'Invalid email or password',
    );
    if (!credentials) {
      throw invalidCredentials;
    }

    const passwordMatches = await this.passwordHasher.compare(
      input.password,
      credentials.passwordHash,
    );
    if (!passwordMatches) {
      throw invalidCredentials;
    }

    const user = await this.users.findById(credentials.id);
    if (!user) {
      throw invalidCredentials;
    }

    const { accessToken, expiresInSeconds } = this.tokenService.issue(user.id);
    return { user: toUserDto(user), accessToken, expiresInSeconds };
  }
}
