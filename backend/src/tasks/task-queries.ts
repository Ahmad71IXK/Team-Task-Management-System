import type { EntityManager } from 'typeorm';
import type { Identity } from '../auth/auth.service';
import { TaskQueryDto } from './dto/task-query.dto';
import { Task } from './entities/task.entity';
import { overdueCondition, visibleTasks } from './task-access';

export function taskDetails(manager: EntityManager, actor: Identity) {
  return visibleTasks(manager.getRepository(Task), actor)
    .innerJoin('task.project', 'project')
    .innerJoinAndSelect('task.membership', 'membership')
    .innerJoin('membership.developer', 'developer')
    .addSelect(['project.id', 'project.name', 'developer.id', 'developer.name']);
}

export function taskView(task: Task) {
  const { membership, project, ...fields } = task;
  const { id, name } = membership.developer;
  return { ...fields, project: { id: project.id, name: project.name }, assignee: { id, name } };
}

export async function listTasks(manager: EntityManager, actor: Identity, input: TaskQueryDto) {
  const { q, projectId, assigneeId, status, priority, overdue, page, pageSize, sortBy, order } = input;
  const query = taskDetails(manager, actor);
  if (projectId) query.andWhere('task.projectId = :projectId', { projectId });
  if (assigneeId) query.andWhere('task.assigneeId = :assigneeId', { assigneeId });
  if (status) query.andWhere('task.status = :status', { status });
  if (priority) query.andWhere('task.priority = :priority', { priority });
  if (overdue === 'true') query.andWhere(overdueCondition);
  if (q) {
    // Treat % and _ as ordinary characters, and keep both alternatives inside the visibility filter.
    query.andWhere(
      '(strpos(lower(task.title), lower(:q)) > 0 OR strpos(lower(task.description), lower(:q)) > 0)',
      { q },
    );
  }

  // Each join is to exactly one row. The DTO restricts sortBy to supported columns.
  const [tasks, total] = await query
    .orderBy('task.' + sortBy, order === 'asc' ? 'ASC' : 'DESC')
    .addOrderBy('task.id', 'ASC')
    .offset((page - 1) * pageSize)
    .limit(pageSize)
    .getManyAndCount();
  return { items: tasks.map(taskView), page, pageSize, total };
}
