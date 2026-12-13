import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { Session } from '../auth/entities/session.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Task } from '../tasks/entities/task.entity';
import { TaskComment } from '../tasks/entities/comment.entity';
import { TaskHistory } from '../tasks/entities/task-history.entity';
import { User } from '../users/entities/user.entity';

export const options = {
  type: 'postgres',
  entities: [User, Session, Project, ProjectMember, Task, TaskComment, TaskHistory],
  migrations: [join(__dirname, 'migrations', '*.js')],
  synchronize: false,
  uuidExtension: 'pgcrypto',
  installExtensions: false,
} satisfies DataSourceOptions;
