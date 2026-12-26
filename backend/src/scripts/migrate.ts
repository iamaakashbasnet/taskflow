import { migrator } from '@/database/migrator';
import { logger } from '@/shared/logger';
import { sequelize } from '@/shared/database';

async function main(): Promise<void> {
  const applied = await migrator.up();
  logger.info({ applied: applied.map((migration) => migration.name) }, 'Migrations up to date');
  await sequelize.close();
}

main().catch(async (error: unknown) => {
  logger.fatal({ err: error }, 'Migration failed');
  await sequelize.close().catch(() => undefined);
  process.exit(1);
});
