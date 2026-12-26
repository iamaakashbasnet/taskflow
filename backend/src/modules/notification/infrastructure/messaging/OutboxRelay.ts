import type { ConfirmChannel } from 'amqplib';
import { OutboxEventModel } from '@/modules/notification/infrastructure/models/OutboxEventModel';
import { EVENTS_EXCHANGE } from '@/modules/notification/infrastructure/messaging/rabbit';
import { logger } from '@/shared/logger';

export class OutboxRelay {
  constructor(private readonly channel: ConfirmChannel) {}

  async publishPending(): Promise<void> {
    const events = await OutboxEventModel.findAll({
      where: { publishedAt: null },
      order: [['createdAt', 'ASC']],
      limit: 20,
    });

    for (const event of events) {
      try {
        const payload = {
          ...event.payload,
          eventId: event.id,
          eventType: event.eventType,
        };
        this.channel.publish(
          EVENTS_EXCHANGE,
          event.eventType,
          Buffer.from(JSON.stringify(payload)),
          { persistent: true, contentType: 'application/json', messageId: event.id },
        );
        await this.channel.waitForConfirms();
        event.publishedAt = new Date();
        await event.save();
      } catch (error) {
        event.attempts += 1;
        await event.save();
        logger.error({ err: error, eventId: event.id }, 'Failed to publish outbox event');
      }
    }
  }
}
