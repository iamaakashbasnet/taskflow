import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';
import { GetOwnProfileUseCase } from '@/modules/user/application/use-cases/GetOwnProfileUseCase';
import { UpdateOwnProfileUseCase } from '@/modules/user/application/use-cases/UpdateOwnProfileUseCase';
import { UserController } from '@/modules/user/http/UserController';

export class UserControllerFactory {
  static make(userRepository: UserRepository): UserController {
    const getOwnProfile = new GetOwnProfileUseCase(userRepository);
    const updateOwnProfile = new UpdateOwnProfileUseCase(userRepository);
    return new UserController(getOwnProfile, updateOwnProfile);
  }
}
