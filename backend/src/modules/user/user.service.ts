import { ConflictError, NotFoundError } from '@/shared/errors';
import { normalizeEmail, type User, type UserRole } from '@/modules/user/user.entity';
import type { UpdateUserProfileInput, UserRepository } from '@/modules/user/user.repository';

export interface UpdateOwnProfileInput {
  name?: string;
  email?: string;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class UserService {
  constructor(private readonly users: UserRepository) {}

  async getOwnProfile(userId: string): Promise<UserDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return toUserDto(user);
  }

  async updateOwnProfile(userId: string, input: UpdateOwnProfileInput): Promise<UserDto> {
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
