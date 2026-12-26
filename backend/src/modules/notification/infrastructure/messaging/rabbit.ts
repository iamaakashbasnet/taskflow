import amqp, { type ChannelModel, type ConfirmChannel } from 'amqplib';
import { env } from '@/config/env';
import { logger } from '@/shared/logger';

export const EVENTS_EXCHANGE = 'taskflow.events';
export const NOTIFICATIONS_QUEUE = 'taskflow.notifications';
export const NOTIFICATIONS_RETRY_QUEUE = 'taskflow.notifications.retry';
export const NOTIFICATIONS_DLQ = 'taskflow.notifications.dlq';
export const MAX_DELIVERY_ATTEMPTS = 3;
export const RETRY_DELAY_MS = 5000;

export interface RabbitConnection {
  connection: ChannelModel;
  channel: ConfirmChannel;
}

export async function connectRabbit(): Promise<RabbitConnection> {
  const connection = await amqp.connect(env.RABBITMQ_URL);
  const channel = await connection.createConfirmChannel();
  await assertTopology(channel);
  logger.info('Connected to RabbitMQ');
  return { connection, channel };
}

export async function assertTopology(channel: ConfirmChannel): Promise<void> {
  await channel.assertExchange(EVENTS_EXCHANGE, 'topic', { durable: true });

  await channel.assertQueue(NOTIFICATIONS_DLQ, { durable: true });

  await channel.assertQueue(NOTIFICATIONS_RETRY_QUEUE, {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': EVENTS_EXCHANGE,
      'x-dead-letter-routing-key': 'task.notification',
      'x-message-ttl': RETRY_DELAY_MS,
    },
  });

  await channel.assertQueue(NOTIFICATIONS_QUEUE, {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': NOTIFICATIONS_DLQ,
    },
  });

  await channel.bindQueue(NOTIFICATIONS_QUEUE, EVENTS_EXCHANGE, 'task.assigned');
  await channel.bindQueue(NOTIFICATIONS_QUEUE, EVENTS_EXCHANGE, 'task.due');
  await channel.bindQueue(NOTIFICATIONS_QUEUE, EVENTS_EXCHANGE, 'task.notification');
}
