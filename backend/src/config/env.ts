import dotenv from 'dotenv';
import { z } from 'zod';

const mode = process.env.NODE_ENV ?? 'development';

/**
 * Loads mode-specific env files first, falling back to `.env`.
 * Process environment variables (Docker, CI, production) always take precedence.
 */
const envFiles = process.env.ENV_FILE
  ? [process.env.ENV_FILE]
  : [`.env.${mode}`, '.env', `../.env.${mode}`, '../.env'];

dotenv.config({ path: envFiles, quiet: true });

const booleanFromString = z.enum(['true', 'false']).transform((value) => value === 'true');
const positiveInt = z.coerce.number().int().positive();

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: positiveInt.default(4000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),

    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    DB_SSL: booleanFromString.default(false),
    DB_LOGGING: booleanFromString.default(false),
    DB_POOL_MAX: positiveInt.default(10),

    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
    JWT_EXPIRES_IN: z.string().min(1).default('1h'),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),

    CORS_ORIGINS: z
      .string()
      .default(
        'http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173',
      ),

    RABBITMQ_URL: z.string().min(1).default('amqp://guest:guest@localhost:5672'),
    SMTP_HOST: z.string().min(1).default('localhost'),
    SMTP_PORT: positiveInt.default(1025),
    SMTP_FROM: z.string().min(1).default('TaskFlow <noreply@taskflow.local>'),
    OUTBOX_POLL_INTERVAL_MS: positiveInt.default(2000),
    DUE_REMINDER_INTERVAL_MS: positiveInt.default(30000),
  })
  .superRefine((values, context) => {
    if (values.NODE_ENV === 'production' && /^(change-me|replace-with)/i.test(values.JWT_SECRET)) {
      context.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET must be replaced with a secure production value',
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration:\n${z.prettifyError(parsed.error)}`);
}

export const env: AppEnv = parsed.data;
