import { Check, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { User } from '../../users/entities/user.entity';
import { Task } from './task.entity';

@Entity('task_status_history')
@Unique('history_task_version', ['taskId', 'taskVersion'])
@Check('history_transition', "(from_status = 'IN_PROGRESS') <> (to_status = 'IN_PROGRESS')")
@Check('history_version', 'task_version > 1')
export class TaskHistory {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid', { name: 'task_id' })
  taskId!: string;

  @ManyToOne(() => Task, { nullable: false })
  @JoinColumn({ name: 'task_id' })
  task!: Task;

  @Column('uuid', { name: 'actor_id' })
  actorId!: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'actor_id' })
  actor!: User;

  @Column({ name: 'from_status', type: 'enum', enum: TaskStatus, enumName: 'task_status' })
  fromStatus!: TaskStatus;

  @Column({ name: 'to_status', type: 'enum', enum: TaskStatus, enumName: 'task_status' })
  toStatus!: TaskStatus;

  @Column('int', { name: 'task_version' })
  taskVersion!: number;

  @CreateDateColumn({ name: 'changed_at', type: 'timestamptz' })
  changedAt!: Date;
}
