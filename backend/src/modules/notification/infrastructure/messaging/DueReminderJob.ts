import { QueryTypes } from 'sequelize';
import { OutboxEventModel } from '@/modules/notification/infrastructure/models/OutboxEventModel';
import { sequelize } from '@/shared/database';
import { logger } from '@/shared/logger';

interface DueTaskRow {
  id: string;
  title: string;
  assignee_id: string;
  due_date: string;
  project_id: string;
}

export class DueReminderJob {
  async run(): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    const dueTasks = await sequelize.query<DueTaskRow>(
      `
      SELECT t.id, t.title, t.assignee_id, t.due_date, t.project_id
      FROM tasks t
      LEFT JOIN task_due_reminders r
        ON r.task_id = t.id AND r.due_date = t.due_date
      WHERE t.deleted_at IS NULL
        AND t.status <> 'COMPLETED'
        AND t.assignee_id IS NOT NULL
        AND t.due_date IS NOT NULL
        AND t.due_date <= :today
        AND r.task_id IS NULL
      `,
      { replacements: { today }, type: QueryTypes.SELECT },
    );

    for (const task of dueTasks) {
      await sequelize.transaction(async (transaction) => {
        const [, insertedCount] = await sequelize.query(
          `
          INSERT INTO task_due_reminders (task_id, due_date)
          VALUES (:taskId, :dueDate)
          ON CONFLICT DO NOTHING
          `,
          { replacements: { taskId: task.id, dueDate: task.due_date }, transaction },
        );
        if (insertedCount === 0) {
          return;
        }
        await OutboxEventModel.create(
          {
            eventType: 'task.due',
            payload: {
              taskId: task.id,
              projectId: task.project_id,
              assigneeId: task.assignee_id,
              taskTitle: task.title,
              dueDate: task.due_date,
            },
          },
          { transaction },
        );
      });
    }

    if (dueTasks.length > 0) {
      logger.info({ count: dueTasks.length }, 'Queued due-date reminders');
    }
  }
}
