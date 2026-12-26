import type { PasswordHasher } from '@/modules/auth/domain/ports/PasswordHasher';
import type { TokenService } from '@/modules/auth/domain/ports/TokenService';
import { AuthenticateTokenUseCase } from '@/modules/auth/application/use-cases/AuthenticateTokenUseCase';
import { LoginUserUseCase } from '@/modules/auth/application/use-cases/LoginUserUseCase';
import { RegisterUserUseCase } from '@/modules/auth/application/use-cases/RegisterUserUseCase';
import { BcryptPasswordHasher } from '@/modules/auth/infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from '@/modules/auth/infrastructure/security/JwtTokenService';
import { AuthController } from '@/modules/auth/http/AuthController';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';

export interface AuthControllerFactoryConfig {
  userRepository: UserRepository;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
}

export interface AuthModule {
  controller: AuthController;
  authenticateToken: AuthenticateTokenUseCase;
}

export class AuthControllerFactory {
  static make(config: AuthControllerFactoryConfig): AuthModule {
    const passwordHasher: PasswordHasher = new BcryptPasswordHasher(config.bcryptRounds);
    const tokenService: TokenService = new JwtTokenService({
      jwtSecret: config.jwtSecret,
      jwtExpiresIn: config.jwtExpiresIn,
    });

    const registerUser = new RegisterUserUseCase(
      config.userRepository,
      passwordHasher,
      tokenService,
    );
    const loginUser = new LoginUserUseCase(config.userRepository, passwordHasher, tokenService);
    const authenticateToken = new AuthenticateTokenUseCase(tokenService, config.userRepository);

    return {
      controller: new AuthController(registerUser, loginUser),
      authenticateToken,
    };
  }
}
