import { DataSource } from 'typeorm';
import { hash, argon2id } from 'argon2';
import { Role } from '../../common/enums/role.enum';
import { TaskPriority as Priority } from '../../common/enums/task-priority.enum';
import { TaskStatus as Status } from '../../common/enums/task-status.enum';
import { User } from '../../users/entities/user.entity';
import { Project } from '../../projects/entities/project.entity';
import { ProjectMember } from '../../projects/entities/project-member.entity';
import { Task } from '../../tasks/entities/task.entity';
import { TaskHistory } from '../../tasks/entities/task-history.entity';
import { TaskComment } from '../../tasks/entities/comment.entity';

const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const [manager, ada, ben] = [id(1), id(2), id(3)];
const [atlas, beacon, cedar] = [id(11), id(12), id(13)];

const tasks = [
  [atlas, ada, 'Draft release notes', Priority.HIGH, Status.TODO, -1],
  [atlas, ada, 'Review access form', Priority.MEDIUM, Status.IN_PROGRESS, 2],
  [atlas, ada, 'Publish guide', Priority.LOW, Status.DONE, -2],
  [atlas, ben, 'Test access form', Priority.HIGH, Status.TODO, 1],
  [beacon, ben, 'Review invoices', Priority.MEDIUM, Status.IN_PROGRESS, -3],
  [beacon, ben, 'Export invoices', Priority.LOW, Status.DONE, 4],
] as const;

export async function seedDemo(db: DataSource, password: string, now = Date.now()) {
  if (password.trim().length < 12 || password.length > 128) {
    throw new Error('Set DEMO_PASSWORD to 12–128 characters.');
  }
  const day = (offset: number) => new Date(now + offset * 86_400_000);
  return db.transaction(async (tx) => {
    // Seed atomically once. Re-running must preserve edits and removed memberships.
    if (await tx.existsBy(User, { id: manager })) return false;

    for (const [userId, name] of [[manager, 'Manager'], [ada, 'Ada'], [ben, 'Ben']]) {
      await tx.insert(User, {
        id: userId, name, email: name.toLowerCase() + '@example.test',
        role: userId === manager ? Role.MANAGER : Role.DEVELOPER,
        passwordHash: await hash(password, { type: argon2id }),
      });
    }
    for (const [projectId, name, members] of [
      [atlas, 'Atlas', [ada, ben]], [beacon, 'Beacon', [ben]], [cedar, 'Cedar', [ada]],
    ] as const) {
      await tx.insert(Project, { id: projectId, name, createdAt: day(-8), updatedAt: day(-8) });
      await tx.insert(ProjectMember, members.map(developerId => ({ projectId, developerId })));
    }
    for (const [index, row] of tasks.entries()) {
      const [projectId, assigneeId, title, priority, status, days] = row;
      const taskId = id(21 + index);
      const version = status === Status.DONE ? 3 : status === Status.IN_PROGRESS ? 2 : 1;
      await tx.insert(Task, {
        id: taskId, projectId, assigneeId, title, description: title + ' for the next release.',
        priority, status, version, deadline: day(days), createdAt: day(-7), updatedAt: day(version - 8),
      });
      if (version >= 2) await tx.insert(TaskHistory, {
        id: id(41 + index), taskId, actorId: assigneeId, taskVersion: 2,
        fromStatus: Status.TODO, toStatus: Status.IN_PROGRESS, changedAt: day(-6),
      });
      if (version === 3) await tx.insert(TaskHistory, {
        id: id(51 + index), taskId, actorId: assigneeId, taskVersion: 3,
        fromStatus: Status.IN_PROGRESS, toStatus: Status.DONE, changedAt: day(-5),
      });
    }
    await tx.insert(TaskComment, {
      id: id(61), taskId: id(22), authorId: manager, createdAt: day(-4),
      body: 'Please include keyboard navigation in the review.',
    });
    return true;
  });
}
