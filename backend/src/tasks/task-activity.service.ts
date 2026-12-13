import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { Identity } from '../auth/auth.service';
import { TaskComment } from './entities/comment.entity';
import { TaskHistory } from './entities/task-history.entity';
import { requireTask } from './task-access';

@Injectable()
export class TaskActivityService {
  constructor(private readonly db: DataSource) {}

  // Use one snapshot for the assignment check and the collection read.
  comments(actor: Identity, taskId: string) {
    return this.db.transaction('REPEATABLE READ', async tx => {
      await requireTask(tx, actor, taskId);
      return tx.createQueryBuilder(TaskComment, 'comment')
        .innerJoin('comment.author', 'author')
        .addSelect(['author.id', 'author.name'])
        .where('comment.taskId = :taskId', { taskId })
        .orderBy('comment.createdAt', 'ASC')
        .addOrderBy('comment.id', 'ASC')
        .getMany();
    });
  }

  addComment(actor: Identity, taskId: string, body: string) {
    return this.db.transaction(async tx => {
      await requireTask(tx, actor, taskId, 'pessimistic_read');
      const comment = await tx.save(TaskComment, { taskId, authorId: actor.id, body });
      return { ...comment, author: { id: actor.id, name: actor.name } };
    });
  }

  history(actor: Identity, taskId: string) {
    return this.db.transaction('REPEATABLE READ', async tx => {
      await requireTask(tx, actor, taskId);
      return tx.createQueryBuilder(TaskHistory, 'event')
        .innerJoin('event.actor', 'actor')
        .addSelect(['actor.id', 'actor.name'])
        .where('event.taskId = :taskId', { taskId })
        .orderBy('event.taskVersion', 'DESC')
        .getMany();
    });
  }
}
