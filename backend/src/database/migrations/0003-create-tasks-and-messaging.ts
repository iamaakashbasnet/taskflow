import type { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }): Promise<void> {
  const transaction = await context.sequelize.transaction();
  try {
    await context.sequelize.query(
      `
      CREATE TABLE tasks (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects (id),
        title varchar(200) NOT NULL,
        description text,
        status varchar(16) NOT NULL DEFAULT 'TODO',
        priority varchar(16) NOT NULL DEFAULT 'MEDIUM',
        due_date date,
        assignee_id uuid REFERENCES users (id),
        created_by_id uuid NOT NULL REFERENCES users (id),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT tasks_title_not_blank CHECK (length(trim(title)) > 0),
        CONSTRAINT tasks_status_check CHECK (status IN ('TODO', 'IN_PROGRESS', 'COMPLETED')),
        CONSTRAINT tasks_priority_check CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH'))
      );

      CREATE INDEX tasks_project_active_idx ON tasks (project_id, updated_at DESC)
        WHERE deleted_at IS NULL;
      CREATE INDEX tasks_project_status_idx ON tasks (project_id, status)
        WHERE deleted_at IS NULL;
      CREATE INDEX tasks_project_priority_idx ON tasks (project_id, priority)
        WHERE deleted_at IS NULL;
      CREATE INDEX tasks_assignee_active_idx ON tasks (assignee_id)
        WHERE deleted_at IS NULL;
      CREATE INDEX tasks_due_incomplete_idx ON tasks (due_date)
        WHERE deleted_at IS NULL AND status <> 'COMPLETED' AND assignee_id IS NOT NULL;

      CREATE TABLE task_activities (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id uuid NOT NULL REFERENCES tasks (id),
        actor_id uuid NOT NULL REFERENCES users (id),
        action varchar(32) NOT NULL,
        field_name varchar(32),
        old_value text,
        new_value text,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT task_activities_action_check CHECK (
          action IN (
            'CREATED',
            'ASSIGNED',
            'UNASSIGNED',
            'STATUS_CHANGED',
            'PRIORITY_CHANGED',
            'DETAILS_UPDATED',
            'DELETED'
          )
        )
      );

      CREATE INDEX task_activities_task_created_idx ON task_activities (task_id, created_at ASC);

      CREATE TABLE notifications (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id uuid NOT NULL,
        user_id uuid NOT NULL REFERENCES users (id),
        type varchar(32) NOT NULL,
        title varchar(200) NOT NULL,
        message text NOT NULL,
        task_id uuid REFERENCES tasks (id),
        read_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT notifications_event_unique UNIQUE (event_id),
        CONSTRAINT notifications_type_check CHECK (type IN ('TASK_ASSIGNED', 'TASK_DUE'))
      );

      CREATE INDEX notifications_user_created_idx ON notifications (user_id, created_at DESC);

      CREATE TABLE processed_events (
        event_id uuid PRIMARY KEY,
        processed_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE outbox_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        event_type varchar(64) NOT NULL,
        payload jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        published_at timestamptz,
        attempts integer NOT NULL DEFAULT 0
      );

      CREATE INDEX outbox_events_unpublished_idx ON outbox_events (created_at ASC)
        WHERE published_at IS NULL;

      CREATE TABLE task_due_reminders (
        task_id uuid NOT NULL REFERENCES tasks (id),
        due_date date NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (task_id, due_date)
      );
      `,
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function down({ context }: { context: QueryInterface }): Promise<void> {
  const transaction = await context.sequelize.transaction();
  try {
    await context.sequelize.query(
      `
      DROP TABLE IF EXISTS task_due_reminders;
      DROP TABLE IF EXISTS outbox_events;
      DROP TABLE IF EXISTS processed_events;
      DROP TABLE IF EXISTS notifications;
      DROP TABLE IF EXISTS task_activities;
      DROP TABLE IF EXISTS tasks;
      `,
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
