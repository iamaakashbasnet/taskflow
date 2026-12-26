import type { UserDto } from '@/modules/user/application/dto/UserDto';

export interface AuthResult {
  user: UserDto;
  accessToken: string;
  expiresInSeconds: number;
}
