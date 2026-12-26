import { env } from '@/config/env';
import { registerModels } from '@/database/models';
import { SequelizeNotificationRepository } from '@/modules/notification/infrastructure/repositories/SequelizeNotificationRepository';
import { DueReminderJob } from '@/modules/notification/infrastructure/messaging/DueReminderJob';
import { EmailSender } from '@/modules/notification/infrastructure/messaging/EmailSender';
import { NotificationConsumer } from '@/modules/notification/infrastructure/messaging/NotificationConsumer';
import { OutboxRelay } from '@/modules/notification/infrastructure/messaging/OutboxRelay';
import { connectRabbit, type RabbitConnection } from '@/modules/notification/infrastructure/messaging/rabbit';
import { sequelize } from '@/shared/database';
import { logger } from '@/shared/logger';

async function connectWithRetry(): Promise<RabbitConnection> {
  let attempt = 0;
  while (true) {
    try {
      return await connectRabbit();
    } catch (error) {
      attempt += 1;
      logger.error({ err: error, attempt }, 'RabbitMQ connection failed; retrying');
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

async function main(): Promise<void> {
  registerModels();
  await sequelize.authenticate();

  const rabbit = await connectWithRetry();
  const notifications = new SequelizeNotificationRepository();
  const relay = new OutboxRelay(rabbit.channel);
  const consumer = new NotificationConsumer(rabbit.channel, notifications, new EmailSender());
  const dueReminderJob = new DueReminderJob();

  await consumer.start();

  const outboxTimer = setInterval(() => {
    void relay.publishPending().catch((error: unknown) => {
      logger.error({ err: error }, 'Outbox relay cycle failed');
    });
  }, env.OUTBOX_POLL_INTERVAL_MS);

  const reminderTimer = setInterval(() => {
    void dueReminderJob.run().catch((error: unknown) => {
      logger.error({ err: error }, 'Due reminder job failed');
    });
  }, env.DUE_REMINDER_INTERVAL_MS);

  void dueReminderJob.run();

  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    logger.info({ signal }, 'Worker shutdown signal received');
    clearInterval(outboxTimer);
    clearInterval(reminderTimer);
    await rabbit.channel.close().catch(() => undefined);
    await rabbit.connection.close().catch(() => undefined);
    await sequelize.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  logger.info('TaskFlow worker started');
}

main().catch(async (error: unknown) => {
  logger.fatal({ err: error }, 'Failed to start TaskFlow worker');
  await sequelize.close().catch(() => undefined);
  process.exit(1);
});
