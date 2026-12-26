import bcrypt from 'bcryptjs';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { ConflictError, UnauthenticatedError } from '@/shared/errors';
import { normalizeEmail, type Actor, type User } from '@/modules/user/user.entity';
import type { UserRepository } from '@/modules/user/user.repository';
import { toUserDto, type UserDto } from '@/modules/user/user.service';

export interface AuthServiceConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: UserDto;
  accessToken: string;
  expiresInSeconds: number;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly config: AuthServiceConfig,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const existing = await this.users.findCredentialsByEmail(email);
    if (existing) {
      throw new ConflictError(
        'An account with this email already exists',
        'EMAIL_ALREADY_REGISTERED',
      );
    }

    const passwordHash = await bcrypt.hash(input.password, this.config.bcryptRounds);
    const user = await this.users.create({
      email,
      name: input.name.trim(),
      passwordHash,
      role: 'MEMBER',
    });

    return this.buildAuthResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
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

    const passwordMatches = await bcrypt.compare(input.password, credentials.passwordHash);
    if (!passwordMatches) {
      throw invalidCredentials;
    }

    const user = await this.users.findById(credentials.id);
    if (!user) {
      throw invalidCredentials;
    }

    return this.buildAuthResult(user);
  }

  async authenticate(token: string): Promise<Actor> {
    const payload = this.verifyToken(token);
    const actor = await this.users.findActorById(payload.userId);
    if (!actor) {
      throw new UnauthenticatedError('INVALID_TOKEN', 'The account for this token no longer exists');
    }
    return actor;
  }

  private buildAuthResult(user: User): AuthResult {
    const accessToken = jwt.sign({}, this.config.jwtSecret, {
      algorithm: 'HS256',
      subject: user.id,
      expiresIn: this.config.jwtExpiresIn as SignOptions['expiresIn'],
    });
    const decoded = jwt.decode(accessToken) as JwtPayload | null;
    const expiresInSeconds =
      decoded && typeof decoded.exp === 'number' && typeof decoded.iat === 'number'
        ? decoded.exp - decoded.iat
        : 0;

    return {
      user: toUserDto(user),
      accessToken,
      expiresInSeconds,
    };
  }

  private verifyToken(token: string): { userId: string } {
    try {
      const decoded = jwt.verify(token, this.config.jwtSecret, { algorithms: ['HS256'] });
      if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
        throw new UnauthenticatedError('INVALID_TOKEN', 'Invalid authentication token');
      }
      return { userId: decoded.sub };
    } catch (error) {
      if (error instanceof UnauthenticatedError) {
        throw error;
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new UnauthenticatedError(
          'TOKEN_EXPIRED',
          'Your session has expired. Please sign in again.',
        );
      }
      throw new UnauthenticatedError('INVALID_TOKEN', 'Invalid authentication token');
    }
  }
}
