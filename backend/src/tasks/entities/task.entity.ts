import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn, VersionColumn } from 'typeorm';
import { TaskPriority } from '../../common/enums/task-priority.enum';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { ProjectMember } from '../../projects/entities/project-member.entity';
import { Project } from '../../projects/entities/project.entity';

@Entity('tasks')
@Index('tasks_assignment_idx', ['projectId', 'assigneeId'])
@Index('tasks_assignee_status_idx', ['assigneeId', 'status'])
@Index('tasks_open_deadline_idx', ['deadline'], { where: "status <> 'DONE'" })
@Check('tasks_content', "btrim(title) <> '' AND btrim(description) <> ''")
@Check('tasks_version', 'version > 0')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid', { name: 'project_id' })
  projectId!: string;

  @ManyToOne(() => Project, { nullable: false })
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @Column('uuid', { name: 'assignee_id' })
  assigneeId!: string;

  @ManyToOne(() => ProjectMember, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'project_id', referencedColumnName: 'projectId', foreignKeyConstraintName: 'tasks_assignee_membership_fk' },
    { name: 'assignee_id', referencedColumnName: 'developerId' },
  ])
  membership!: ProjectMember;

  @Column({ length: 160 })
  title!: string;

  @Column('text')
  description!: string;

  @Column({ type: 'enum', enum: TaskPriority, enumName: 'task_priority' })
  priority!: TaskPriority;

  @Column('timestamptz')
  deadline!: Date;

  @Column({ type: 'enum', enum: TaskStatus, enumName: 'task_status', default: TaskStatus.TODO })
  status!: TaskStatus;

  @VersionColumn({ default: 1 })
  version!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
