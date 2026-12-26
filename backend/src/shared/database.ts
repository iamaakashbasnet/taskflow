import { Sequelize } from 'sequelize';
import { env } from '@/config/env';
import { logger } from '@/shared/logger';

/**
 * Single managed Sequelize connection pool for the process.
 * Every model and repository uses this instance; lifecycle is owned by the process entry point.
 */
export const sequelize = new Sequelize(env.DATABASE_URL, {
  dialect: 'postgres',
  logging: env.DB_LOGGING
    ? (sql: string) => {
        logger.debug({ sql }, 'sequelize query');
      }
    : false,
  dialectOptions: env.DB_SSL
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {},
  pool: {
    max: env.DB_POOL_MAX,
    min: 0,
    acquire: 30_000,
    idle: 10_000,
  },
  define: {
    underscored: true,
    timestamps: true,
  },
});
