import { ConflictError, NotFoundError } from '@/shared/errors';
import { toUserDto, type UserDto } from '@/modules/user/application/dto/UserDto';
import { normalizeEmail } from '@/modules/user/domain/entities/User';
import type {
  UpdateUserProfileInput,
  UserRepository,
} from '@/modules/user/domain/repositories/UserRepository';

export interface UpdateOwnProfileInput {
  name?: string;
  email?: string;
}

export class UpdateOwnProfileUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(userId: string, input: UpdateOwnProfileInput): Promise<UserDto> {
    const existing = await this.users.findById(userId);
    if (!existing) {
      throw new NotFoundError('User not found');
    }

    const changes: UpdateUserProfileInput = {};

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (name !== existing.name) {
        changes.name = name;
      }
    }

    if (input.email !== undefined) {
      const email = normalizeEmail(input.email);
      if (email !== existing.email) {
        const owner = await this.users.findCredentialsByEmail(email);
        if (owner && owner.id !== userId) {
          throw new ConflictError(
            'An account with this email already exists',
            'EMAIL_ALREADY_REGISTERED',
          );
        }
        changes.email = email;
      }
    }

    if (changes.name === undefined && changes.email === undefined) {
      return toUserDto(existing);
    }

    const updated = await this.users.updateProfile(userId, changes);
    return toUserDto(updated);
  }
}
