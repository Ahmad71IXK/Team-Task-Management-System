import type { Repository } from 'typeorm';
import type { Identity } from '../auth/auth.service';
import { Role } from '../common/enums/role.enum';
import { Task } from './entities/task.entity';

// Append additional filters with andWhere so the assignment check stays in place.
export function visibleTasks(tasks: Repository<Task>, actor: Identity) {
  const query = tasks.createQueryBuilder('task');
  if (actor.role !== Role.MANAGER) {
    query.andWhere('task.assigneeId = :viewerId', { viewerId: actor.id });
  }
  return query;
}
