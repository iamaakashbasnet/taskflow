import { ValidationError } from '@/shared/errors';

export type UserRole = 'ADMIN' | 'MEMBER';

/** The authenticated principal performing an action. */
export interface Actor {
  readonly id: string;
  readonly role: UserRole;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normalizes and validates an email address; emails are stored lowercase. */
export function normalizeEmail(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (normalized.length > 255 || !EMAIL_PATTERN.test(normalized)) {
    throw new ValidationError('Invalid email address', [
      { path: 'email', message: 'Must be a valid email address' },
    ]);
  }
  return normalized;
}

export class User {
  constructor(
    readonly id: string,
    readonly email: string,
    readonly name: string,
    readonly passwordHash: string,
    readonly role: UserRole,
    readonly createdAt: Date,
    readonly updatedAt: Date,
  ) {}

  toActor(): Actor {
    return { id: this.id, role: this.role };
  }
}
