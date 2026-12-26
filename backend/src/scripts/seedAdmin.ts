import { env } from '@/config/env';
import { seedAdmin } from '@/database/seeders/adminSeeder';
import { SequelizeUserRepository } from '@/modules/user/infrastructure/repositories/SequelizeUserRepository';
import { sequelize } from '@/shared/database';
import { logger } from '@/shared/logger';

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME;

  if (!email || !password || !name) {
    throw new Error('ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME must be set to seed the admin');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long');
  }

  const result = await seedAdmin(new SequelizeUserRepository(), {
    name,
    email,
    password,
    bcryptRounds: env.BCRYPT_ROUNDS,
  });

  logger.info(
    { email: result.email, created: result.created },
    result.created ? 'Seeded admin account' : 'Admin account already exists; nothing to do',
  );
  await sequelize.close();
}

main().catch(async (error: unknown) => {
  logger.fatal({ err: error }, 'Admin seeding failed');
  await sequelize.close().catch(() => undefined);
  process.exit(1);
});
