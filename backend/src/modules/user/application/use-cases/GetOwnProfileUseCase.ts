import { NotFoundError } from '@/shared/errors';
import { toUserDto, type UserDto } from '@/modules/user/application/dto/UserDto';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';

export class GetOwnProfileUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(userId: string): Promise<UserDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return toUserDto(user);
  }
}
