import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import type { Identity } from '../auth/auth.service';
import { ProjectsService } from '../projects/projects.service';
import { TaskQueryDto } from './dto/task-query.dto';
import { ChangeStatusDto, CreateTaskDto, UpdateTaskDto } from './dto/task.dto';
import { Task } from './entities/task.entity';
import { TaskHistory } from './entities/task-history.entity';
import { requireTask } from './task-access';
import { listTasks, taskDetails, taskView } from './task-queries';
import { assertTransition } from './task-status';

@Injectable()
export class TasksService {
  constructor(private readonly db: DataSource, private readonly projects: ProjectsService) {}

  list(actor: Identity, filters: TaskQueryDto) {
    return listTasks(this.db.manager, actor, filters);
  }

  async detail(actor: Identity, id: string, manager = this.db.manager) {
    const task = await taskDetails(manager, actor).andWhere('task.id = :id', { id }).getOne();
    if (!task) throw new NotFoundException('Task not found.');
    return taskView(task);
  }

  create(actor: Identity, input: CreateTaskDto) {
    return this.db.transaction(async tx => {
      await this.projects.requireProject(input.projectId, tx);
      await this.projects.requireAssignee(tx, input.projectId, input.assigneeId);
      const task = tx.create(Task, { ...input, deadline: new Date(input.deadline) });
      await tx.save(task);
      return this.detail(actor, task.id, tx);
    });
  }

  update(actor: Identity, id: string, input: UpdateTaskDto) {
    const { version, deadline, ...fields } = input;
    if (deadline === undefined && Object.values(fields).every(value => value === undefined)) {
      throw new BadRequestException('Provide at least one field to update.');
    }
    return this.db.transaction(async tx => {
      const task = await this.lockForEdit(tx, actor, id, version);
      if (fields.assigneeId) {
        await this.projects.requireAssignee(tx, task.projectId, fields.assigneeId);
      }
      await tx.update(Task, id, {
        ...fields,
        deadline: deadline === undefined ? undefined : new Date(deadline),
        updatedAt: new Date(),
      });
      return this.detail(actor, id, tx);
    });
  }

  changeStatus(actor: Identity, id: string, input: ChangeStatusDto) {
    return this.db.transaction(async tx => {
      const task = await this.lockForEdit(tx, actor, id, input.version);
      assertTransition(task.status, input.status, actor.role);

      const changedAt = new Date();
      await tx.update(Task, id, { status: input.status, updatedAt: changedAt });
      const updated = await this.detail(actor, id, tx);
      await tx.insert(TaskHistory, {
        taskId: id, actorId: actor.id, fromStatus: task.status, toStatus: input.status,
        taskVersion: updated.version, changedAt,
      });
      return updated;
    });
  }

  private async lockForEdit(tx: EntityManager, actor: Identity, id: string, version: number) {
    // Read the current assignment and version under the same lock for both kinds of edit.
    const task = await requireTask(tx, actor, id, 'pessimistic_write');
    if (task.version !== version) {
      throw new ConflictException('The task changed. Reload it before saving.');
    }
    return task;
  }
}
