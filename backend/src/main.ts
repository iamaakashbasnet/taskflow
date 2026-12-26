import { createApp } from '@/app';
import { env } from '@/config/env';
import { sequelize } from '@/shared/database';
import { logger } from '@/shared/logger';

function main(): void {
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, environment: env.NODE_ENV }, 'TaskFlow API listening');
  });

  let shuttingDown = false;

  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info({ signal }, 'Shutdown signal received; closing API');

    const forceExitTimer = setTimeout(() => {
      logger.error('Graceful shutdown timed out; forcing exit');
      process.exit(1);
    }, 10_000);
    forceExitTimer.unref();

    server.close((closeError) => {
      void (async () => {
        try {
          await sequelize.close();
          clearTimeout(forceExitTimer);
          logger.info('HTTP server and database pool closed');
          process.exit(closeError ? 1 : 0);
        } catch (error) {
          logger.error({ err: error }, 'Error while closing resources');
          process.exit(1);
        }
      })();
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
  });
}

try {
  main();
} catch (error) {
  logger.fatal({ err: error }, 'Failed to start TaskFlow API');
  process.exit(1);
}
