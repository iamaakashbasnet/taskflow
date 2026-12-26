import type { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }): Promise<void> {
  const transaction = await context.sequelize.transaction();
  try {
    await context.sequelize.query(
      `
      CREATE TABLE projects (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(160) NOT NULL,
        description text,
        created_by_id uuid NOT NULL REFERENCES users (id),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT projects_name_not_blank CHECK (length(trim(name)) > 0)
      );

      CREATE INDEX projects_created_by_id_idx ON projects (created_by_id);
      CREATE INDEX projects_active_updated_at_idx ON projects (updated_at DESC)
        WHERE deleted_at IS NULL;
      CREATE INDEX projects_active_name_idx ON projects (name)
        WHERE deleted_at IS NULL;

      CREATE TABLE project_members (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects (id),
        user_id uuid NOT NULL REFERENCES users (id),
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT project_members_project_user_unique UNIQUE (project_id, user_id)
      );

      CREATE INDEX project_members_user_id_idx ON project_members (user_id);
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
      DROP TABLE IF EXISTS project_members;
      DROP TABLE IF EXISTS projects;
      `,
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
