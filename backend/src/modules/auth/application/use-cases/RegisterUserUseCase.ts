import { ConflictError } from '@/shared/errors';
import type { PasswordHasher } from '@/modules/auth/domain/ports/PasswordHasher';
import type { TokenService } from '@/modules/auth/domain/ports/TokenService';
import type { AuthResult } from '@/modules/auth/application/dto/AuthResult';
import { toUserDto } from '@/modules/user/application/dto/UserDto';
import { normalizeEmail } from '@/modules/user/domain/entities/User';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export class RegisterUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: RegisterInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const existing = await this.users.findCredentialsByEmail(email);
    if (existing) {
      throw new ConflictError(
        'An account with this email already exists',
        'EMAIL_ALREADY_REGISTERED',
      );
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.users.create({
      email,
      name: input.name.trim(),
      passwordHash,
      role: 'MEMBER',
    });

    const { accessToken, expiresInSeconds } = this.tokenService.issue(user.id);
    return { user: toUserDto(user), accessToken, expiresInSeconds };
  }
}
