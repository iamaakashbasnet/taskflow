import { UniqueConstraintError } from 'sequelize';
import type { Actor } from '@/modules/user/domain/entities/User';
import { User } from '@/modules/user/domain/entities/User';
import type {
  CreateUserInput,
  UpdateUserProfileInput,
  UserCredentials,
  UserRepository,
} from '@/modules/user/domain/repositories/UserRepository';
import { UserModel } from '@/modules/user/infrastructure/models/UserModel';
import { ConflictError, NotFoundError } from '@/shared/errors';

function toDomainUser(model: UserModel): User {
  return new User(
    model.id,
    model.email,
    model.name,
    model.passwordHash,
    model.role,
    model.createdAt,
    model.updatedAt,
  );
}

function emailAlreadyRegistered(): ConflictError {
  return new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_REGISTERED');
}

export class SequelizeUserRepository implements UserRepository {
  async findById(id: string): Promise<User | null> {
    const model = await UserModel.findByPk(id);
    return model ? toDomainUser(model) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const model = await UserModel.findOne({ where: { email } });
    return model ? toDomainUser(model) : null;
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    const model = await UserModel.findOne({
      where: { email },
      attributes: ['id', 'passwordHash', 'role'],
    });
    if (!model) {
      return null;
    }
    return {
      id: model.id,
      passwordHash: model.passwordHash,
      role: model.role,
    };
  }

  async findActorById(id: string): Promise<Actor | null> {
    const model = await UserModel.findByPk(id, { attributes: ['id', 'role'] });
    if (!model) {
      return null;
    }
    return { id: model.id, role: model.role };
  }

  async create(input: CreateUserInput): Promise<User> {
    try {
      const model = await UserModel.create({
        email: input.email,
        name: input.name,
        passwordHash: input.passwordHash,
        role: input.role,
      });
      return toDomainUser(model);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw emailAlreadyRegistered();
      }
      throw error;
    }
  }

  async updateProfile(id: string, input: UpdateUserProfileInput): Promise<User> {
    try {
      const [affectedCount, updatedRows] = await UserModel.update(input, {
        where: { id },
        returning: true,
      });
      const updated = updatedRows[0];
      if (affectedCount === 0 || !updated) {
        throw new NotFoundError('User not found');
      }
      return toDomainUser(updated);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw emailAlreadyRegistered();
      }
      throw error;
    }
  }
}
