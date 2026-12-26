import type { Actor, User, UserRole } from '@/modules/user/domain/entities/User';

export interface UserCredentials {
  id: string;
  passwordHash: string;
  role: UserRole;
}

export interface CreateUserInput {
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
}

export interface UpdateUserProfileInput {
  name?: string;
  email?: string;
}

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findCredentialsByEmail(email: string): Promise<UserCredentials | null>;
  findActorById(id: string): Promise<Actor | null>;
  create(input: CreateUserInput): Promise<User>;
  updateProfile(id: string, input: UpdateUserProfileInput): Promise<User>;
}
