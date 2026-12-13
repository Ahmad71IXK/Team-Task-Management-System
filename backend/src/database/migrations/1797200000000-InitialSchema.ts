import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797200000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TYPE user_role AS ENUM ('MANAGER', 'DEVELOPER');
      CREATE TYPE task_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH');
      CREATE TYPE task_status AS ENUM ('TODO', 'IN_PROGRESS', 'DONE');

      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL CONSTRAINT users_name_present CHECK (btrim(name) <> ''),
        email text NOT NULL UNIQUE CONSTRAINT users_email_normalized
          CHECK (email = lower(btrim(email)) AND email <> ''),
        password_hash text NOT NULL,
        role user_role NOT NULL
      );

      CREATE TABLE sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        token_hash text NOT NULL UNIQUE,
        user_id uuid NOT NULL REFERENCES users(id),
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT sessions_expiry CHECK (expires_at > created_at)
      );
      CREATE INDEX sessions_expiry_idx ON sessions (expires_at);

      CREATE TABLE projects (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(120) NOT NULL CONSTRAINT projects_name_present CHECK (btrim(name) <> ''),
        description text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE project_members (
        project_id uuid NOT NULL REFERENCES projects(id),
        developer_id uuid NOT NULL REFERENCES users(id),
        PRIMARY KEY (project_id, developer_id)
      );
      CREATE INDEX members_developer_idx ON project_members (developer_id, project_id);

      CREATE TABLE tasks (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects(id),
        assignee_id uuid NOT NULL,
        title varchar(160) NOT NULL,
        description text NOT NULL,
        priority task_priority NOT NULL,
        deadline timestamptz NOT NULL,
        status task_status NOT NULL DEFAULT 'TODO',
        version integer NOT NULL DEFAULT 1 CONSTRAINT tasks_version CHECK (version > 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT tasks_content CHECK (btrim(title) <> '' AND btrim(description) <> ''),
        CONSTRAINT tasks_assignee_membership_fk FOREIGN KEY (project_id, assignee_id)
          REFERENCES project_members(project_id, developer_id) ON DELETE RESTRICT
      );
      CREATE INDEX tasks_assignment_idx ON tasks (project_id, assignee_id);
      CREATE INDEX tasks_assignee_status_idx ON tasks (assignee_id, status);
      CREATE INDEX tasks_open_deadline_idx ON tasks (deadline) WHERE status <> 'DONE';

      CREATE TABLE task_comments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id uuid NOT NULL REFERENCES tasks(id),
        author_id uuid NOT NULL REFERENCES users(id),
        body varchar(2000) NOT NULL CONSTRAINT comments_body CHECK (btrim(body) <> ''),
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX comments_timeline_idx ON task_comments (task_id, created_at);

      CREATE TABLE task_status_history (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id uuid NOT NULL REFERENCES tasks(id),
        actor_id uuid NOT NULL REFERENCES users(id),
        from_status task_status NOT NULL,
        to_status task_status NOT NULL,
        task_version integer NOT NULL CONSTRAINT history_version CHECK (task_version > 1),
        changed_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT history_task_version UNIQUE (task_id, task_version),
        -- Every permitted transition enters or leaves In Progress.
        CONSTRAINT history_transition CHECK (
          (from_status = 'IN_PROGRESS') <> (to_status = 'IN_PROGRESS')
        )
      );
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DROP TABLE task_status_history, task_comments, tasks, project_members, projects, sessions, users;
      DROP TYPE task_status, task_priority, user_role;
    `);
  }
}
