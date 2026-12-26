import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import type {
  IssuedAccessToken,
  TokenService,
} from '@/modules/auth/domain/ports/TokenService';
import { UnauthenticatedError } from '@/shared/errors';

export interface JwtTokenServiceConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
}

export class JwtTokenService implements TokenService {
  constructor(private readonly config: JwtTokenServiceConfig) {}

  issue(userId: string): IssuedAccessToken {
    const accessToken = jwt.sign({}, this.config.jwtSecret, {
      algorithm: 'HS256',
      subject: userId,
      expiresIn: this.config.jwtExpiresIn as SignOptions['expiresIn'],
    });
    const decoded = jwt.decode(accessToken) as JwtPayload | null;
    const expiresInSeconds =
      decoded && typeof decoded.exp === 'number' && typeof decoded.iat === 'number'
        ? decoded.exp - decoded.iat
        : 0;

    return { accessToken, expiresInSeconds };
  }

  verify(token: string): { userId: string } {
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
