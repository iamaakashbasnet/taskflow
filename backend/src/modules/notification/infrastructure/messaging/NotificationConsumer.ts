import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import type { NotificationRepository } from '@/modules/notification/domain/repositories/NotificationRepository';
import { EmailSender } from '@/modules/notification/infrastructure/messaging/EmailSender';
import {
  MAX_DELIVERY_ATTEMPTS,
  NOTIFICATIONS_DLQ,
  NOTIFICATIONS_QUEUE,
  NOTIFICATIONS_RETRY_QUEUE,
} from '@/modules/notification/infrastructure/messaging/rabbit';
import { UserModel } from '@/modules/user/infrastructure/models/UserModel';
import { logger } from '@/shared/logger';

interface NotificationEvent {
  eventId: string;
  eventType: string;
  taskId: string;
  assigneeId: string;
  taskTitle: string;
  dueDate?: string;
}

export class NotificationConsumer {
  constructor(
    private readonly channel: ConfirmChannel,
    private readonly notifications: NotificationRepository,
    private readonly emailSender: EmailSender,
  ) {}

  async start(): Promise<void> {
    await this.channel.prefetch(1);
    await this.channel.consume(NOTIFICATIONS_QUEUE, (message) => {
      void this.handle(message);
    });
    logger.info('Notification consumer started');
  }

  private async handle(message: ConsumeMessage | null): Promise<void> {
    if (!message) {
      return;
    }

    try {
      const event = parseEvent(message);
      if (await this.notifications.hasProcessed(event.eventId)) {
        this.channel.ack(message);
        return;
      }

      const assignee = await UserModel.findByPk(event.assigneeId, {
        attributes: ['id', 'email', 'name'],
      });
      if (!assignee) {
        throw new Error(`Assignee ${event.assigneeId} was not found`);
      }

      const isDue = event.eventType === 'task.due';
      const title = isDue ? 'Task due today' : 'Task assigned to you';
      const body = isDue
        ? `Task "${event.taskTitle}" is due${event.dueDate ? ` on ${event.dueDate}` : ''}.`
        : `You were assigned to "${event.taskTitle}".`;

      await this.notifications.createIfNew({
        eventId: event.eventId,
        userId: assignee.id,
        type: isDue ? 'TASK_DUE' : 'TASK_ASSIGNED',
        title,
        message: body,
        taskId: event.taskId,
      });
      await this.emailSender.send(assignee.email, title, body);
      await this.notifications.markProcessed(event.eventId);
      this.channel.ack(message);
    } catch (error) {
      const attempts = readAttempts(message) + 1;
      logger.error({ err: error, attempts }, 'Notification handling failed');
      if (attempts >= MAX_DELIVERY_ATTEMPTS) {
        this.channel.sendToQueue(NOTIFICATIONS_DLQ, message.content, {
          persistent: true,
          headers: { ...message.properties.headers, 'x-attempts': attempts },
        });
        this.channel.ack(message);
        return;
      }

      this.channel.sendToQueue(NOTIFICATIONS_RETRY_QUEUE, message.content, {
        persistent: true,
        headers: { ...message.properties.headers, 'x-attempts': attempts },
      });
      this.channel.ack(message);
    }
  }
}

function parseEvent(message: ConsumeMessage): NotificationEvent {
  const parsed = JSON.parse(message.content.toString()) as Partial<NotificationEvent>;
  if (!parsed.eventId || !parsed.eventType || !parsed.taskId || !parsed.assigneeId || !parsed.taskTitle) {
    throw new Error('Notification event payload is incomplete');
  }
  return {
    eventId: parsed.eventId,
    eventType: parsed.eventType,
    taskId: parsed.taskId,
    assigneeId: parsed.assigneeId,
    taskTitle: parsed.taskTitle,
    dueDate: parsed.dueDate,
  };
}

function readAttempts(message: ConsumeMessage): number {
  const raw = message.properties.headers?.['x-attempts'];
  return typeof raw === 'number' ? raw : 0;
}
