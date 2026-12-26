export interface IssuedAccessToken {
  accessToken: string;
  expiresInSeconds: number;
}

export interface TokenService {
  issue(userId: string): IssuedAccessToken;
  verify(token: string): { userId: string };
}
