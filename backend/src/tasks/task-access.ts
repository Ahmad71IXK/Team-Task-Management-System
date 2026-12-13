import { NotFoundException } from '@nestjs/common';
import type { EntityManager, Repository } from 'typeorm';
import type { Identity } from '../auth/auth.service';
import { Role } from '../common/enums/role.enum';
import { Task } from './entities/task.entity';

export const overdueCondition = "task.deadline < CURRENT_TIMESTAMP AND task.status <> 'DONE'";

// Also used in the project LEFT JOIN so projects with no visible tasks are retained.
export function taskScope(actor: Identity) {
  return actor.role === Role.MANAGER ? 'TRUE' : 'task.assigneeId = :viewerId';
}

// Append additional filters with andWhere so the assignment check stays in place.
export function visibleTasks(tasks: Repository<Task>, actor: Identity) {
  return tasks.createQueryBuilder('task').andWhere(taskScope(actor), { viewerId: actor.id });
}

export async function requireTask(
  tx: EntityManager, actor: Identity, id: string, lock?: 'pessimistic_read' | 'pessimistic_write',
) {
  const query = visibleTasks(tx.getRepository(Task), actor).andWhere('task.id = :id', { id });
  if (lock) query.setLock(lock);
  const task = await query.getOne();
  if (!task) throw new NotFoundException('Task not found.');
  return task;
}
