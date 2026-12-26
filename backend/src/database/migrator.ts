import path from 'node:path';
import type { QueryInterface } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';
import { logger } from '@/shared/logger';
import { sequelize } from '@/shared/database';

const migrationLogger = logger.child({ component: 'migrations' });

interface MigrationModule {
  up: (params: { context: QueryInterface }) => Promise<void>;
  down: (params: { context: QueryInterface }) => Promise<void>;
}

function loadMigrationModule(filePath: string): MigrationModule {
  // Migrations are plain CommonJS modules exporting `up` and `down`.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require(filePath) as MigrationModule;
}

/**
 * Umzug migrator backed by Sequelize's `schema_migrations` table.
 * Resolves `.ts` files in development (tsx) and `.js` files in the compiled build.
 */
export const migrator = new Umzug({
  migrations: {
    glob: ['migrations/*.{ts,js}', { cwd: __dirname }],
    resolve: ({ name, path: filePath }) => {
      if (!filePath) {
        throw new Error(`Migration "${name}" could not be resolved to a file`);
      }
      return {
        name,
        up: async () => {
          await loadMigrationModule(filePath).up({ context: sequelize.getQueryInterface() });
          migrationLogger.info({ migration: name }, 'Migration applied');
        },
        down: async () => {
          await loadMigrationModule(filePath).down({ context: sequelize.getQueryInterface() });
          migrationLogger.info({ migration: name }, 'Migration reverted');
        },
      };
    },
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize, tableName: 'schema_migrations' }),
  logger: {
    info: (...args: unknown[]) => {
      const text = args.filter((arg): arg is string => typeof arg === 'string').join(' ');
      if (text) migrationLogger.info(text);
    },
    warn: (...args: unknown[]) => {
      const text = args.filter((arg): arg is string => typeof arg === 'string').join(' ');
      if (text) migrationLogger.warn(text);
    },
    error: (...args: unknown[]) => {
      const text = args.filter((arg): arg is string => typeof arg === 'string').join(' ');
      if (text) migrationLogger.error(text);
    },
    debug: () => undefined,
  },
});
