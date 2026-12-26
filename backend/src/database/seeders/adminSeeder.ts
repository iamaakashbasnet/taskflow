import bcrypt from 'bcryptjs';
import type { UserRepository } from '@/modules/user/domain/repositories/UserRepository';
import { normalizeEmail } from '@/modules/user/domain/entities/User';

export interface SeedAdminConfig {
  name: string;
  email: string;
  password: string;
  bcryptRounds: number;
}

export interface SeedAdminResult {
  created: boolean;
  userId: string;
  email: string;
}

/**
 * Idempotently creates the seeded ADMIN account. Existing accounts are never
 * modified; if the email already belongs to a non-admin, seeding fails loudly.
 */
export async function seedAdmin(
  users: UserRepository,
  config: SeedAdminConfig,
): Promise<SeedAdminResult> {
  const email = normalizeEmail(config.email);
  const existing = await users.findCredentialsByEmail(email);

  if (existing) {
    if (existing.role !== 'ADMIN') {
      throw new Error(
        `Account ${email} already exists but is not an ADMIN; refusing to overwrite it`,
      );
    }
    return { created: false, userId: existing.id, email };
  }

  const passwordHash = await bcrypt.hash(config.password, config.bcryptRounds);
  const user = await users.create({
    email,
    name: config.name.trim(),
    passwordHash,
    role: 'ADMIN',
  });
  return { created: true, userId: user.id, email };
}
